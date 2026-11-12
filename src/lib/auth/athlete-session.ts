import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getAthleteLogin } from "@/lib/data/athlete-logins";
import { getAthlete } from "@/lib/data/athletes";
import type { Athlete } from "@/lib/types";

/**
 * Sessão do atleta, separada da sessão da comissão:
 * - cookie com outro nome;
 * - chave derivada do SESSION_SECRET com um prefixo próprio (um cookie de atleta nunca vale no painel,
 *   e o da comissão nunca vale aqui), sem precisar de variável nova na Vercel.
 * O atleta usa o site no navegador do celular (sem instalar): o cookie é HttpOnly e definido pelo
 * servidor, então o Safari não apaga em 7 dias como faz com cookie criado por JavaScript.
 */
export const ATHLETE_COOKIE_NAME = "titans_atleta";
const SESSION_DAYS = 180;
const SESSION_SECONDS = 60 * 60 * 24 * SESSION_DAYS;

let cachedKey: Uint8Array | null = null;

/** Chave HMAC própria da área do atleta: SHA-256("atleta:" + SESSION_SECRET). */
export async function getAthleteKey(): Promise<Uint8Array> {
  if (cachedKey) return cachedKey;
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("Falta a variável SESSION_SECRET no .env.local");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`atleta:${secret}`));
  cachedKey = new Uint8Array(digest);
  return cachedKey;
}

type AthleteTokenPayload = { sub: string; v: number; mc: boolean };

/** Cria o cookie depois do login. `mustChange` = ainda está com a senha provisória. */
export async function createAthleteSession(athleteId: string, sessionVersion: number, mustChange: boolean) {
  const token = await new SignJWT({ v: sessionVersion, mc: mustChange, typ: "atleta" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(athleteId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(await getAthleteKey());

  const cookieStore = await cookies();
  cookieStore.set(ATHLETE_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

async function readToken(): Promise<AthleteTokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ATHLETE_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, await getAthleteKey());
    if (payload.typ !== "atleta" || typeof payload.sub !== "string" || typeof payload.v !== "number") return null;
    return { sub: payload.sub, v: payload.v, mc: payload.mc === true };
  } catch {
    return null;
  }
}

export type AthleteSession = { athlete: Athlete; mustChange: boolean };

/**
 * Sessão válida de verdade: assinatura ok, atleta ativo e a versão da sessão igual à do banco
 * (gerar senha nova na comissão derruba as sessões antigas na hora).
 */
export async function getAthleteSession(): Promise<AthleteSession | null> {
  const token = await readToken();
  if (!token) return null;
  const [login, athlete] = await Promise.all([getAthleteLogin(token.sub), getAthlete(token.sub)]);
  if (!login || !athlete) return null;
  if (login.session_version !== token.v) return null;
  if (athlete.status !== "ativo") return null;
  // ainda com a provisória: a sessão vale só enquanto ela vale (72 h), mesmo com o cookie de 180 dias
  if (login.must_change && login.temp_expires_at && Date.parse(login.temp_expires_at) < Date.now()) return null;
  return { athlete, mustChange: login.must_change };
}

/** Para as server actions da área do atleta. */
export async function requireAthleteSession(): Promise<AthleteSession> {
  const session = await getAthleteSession();
  if (!session) throw new Error("Sessão expirada. Entre de novo.");
  return session;
}

export async function destroyAthleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete(ATHLETE_COOKIE_NAME);
}
