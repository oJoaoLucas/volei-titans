import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { isRole, TEAM, type Role } from "@/lib/auth/roles";
import { supabaseAdmin } from "@/lib/supabase/admin";

const COOKIE_NAME = "titans_session";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("Falta a variável SESSION_SECRET no .env.local");
  }
  return new TextEncoder().encode(secret);
}

export type SessionPayload = {
  actorName: string;
  /** papel do login (admin, comissão técnica ou financeiro); ver src/lib/auth/roles.ts */
  role: Role;
};

/** Cria o cookie de sessão assinado após o login com sucesso. */
export async function createSession(actorName: string, role: Role) {
  const token = await new SignJWT({ actorName, role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${THIRTY_DAYS}s`)
    .sign(getSecretKey());

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: THIRTY_DAYS,
  });
}

/* ---------- derrubar sessões (senha vazou) ---------- */

// guarda por 30 s para não ir ao banco a cada tela; quem derruba limpa na hora
let revokedCache: { at: number; value: Partial<Record<Role, number>> } | null = null;

/** Para cada papel, o instante (ms) a partir do qual a sessão vale. Sem a migration 0028, nada é derrubado. */
export async function sessionsValidAfter(): Promise<Partial<Record<Role, number>>> {
  if (revokedCache && Date.now() - revokedCache.at < 30_000) return revokedCache.value;
  const { data, error } = await supabaseAdmin.from("settings").select("sessions_valid_after").eq("id", 1).maybeSingle();
  const value = !error && data?.sessions_valid_after && typeof data.sessions_valid_after === "object" ? (data.sessions_valid_after as Partial<Record<Role, number>>) : {};
  revokedCache = { at: Date.now(), value };
  return value;
}

/**
 * Desconecta todos os aparelhos que entraram com esses papéis. Devolve false se a migration 0028
 * ainda não rodou. Quem está fazendo isso continua dentro (o cookie dele é renovado).
 */
export async function revokeSessions(roles: Role[], keep: SessionPayload | null): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from("settings").select("sessions_valid_after").eq("id", 1).maybeSingle();
  if (error) return false;
  // em segundos inteiros: o token novo (iat em segundos) feito agora continua valendo
  const now = Math.floor(Date.now() / 1000) * 1000;
  const next = { ...((data?.sessions_valid_after as Record<string, number> | null) ?? {}) };
  for (const r of roles) next[r] = now;
  const { error: upErr } = await supabaseAdmin.from("settings").update({ sessions_valid_after: next }).eq("id", 1);
  if (upErr) return false;
  revokedCache = { at: Date.now(), value: next };
  if (keep && roles.includes(keep.role)) await createSession(keep.actorName, keep.role);
  return true;
}

/** Lê e valida a sessão atual. Retorna null se não houver sessão ou se for inválida/expirada/derrubada. */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    // sessão antiga (de antes dos papéis) não tem role: vale como deslogado
    if (typeof payload.actorName !== "string" || !isRole(payload.role)) return null;
    // sessão aberta antes de alguém clicar em "desconectar todos os aparelhos" desse papel
    const validAfter = (await sessionsValidAfter())[payload.role];
    if (validAfter && (payload.iat ?? 0) * 1000 < validAfter) return null;
    return { actorName: payload.actorName, role: payload.role };
  } catch {
    return null;
  }
}

/**
 * Usada nas server actions e rotas como segunda camada de proteção (além do proxy).
 * Por padrão só admin e comissão passam: o financeiro só entra onde a chamada liberar de propósito
 * (ex.: requireSession(MONEY) nas mensalidades).
 */
export async function requireSession(allowed: Role[] = TEAM): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new Error("Sessão inválida ou expirada. Faça login novamente.");
  }
  if (!allowed.includes(session.role)) {
    throw new Error("Este login não tem acesso a isso.");
  }
  return session;
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export { COOKIE_NAME as SESSION_COOKIE_NAME };
