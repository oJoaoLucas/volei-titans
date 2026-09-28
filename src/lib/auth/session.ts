import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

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
};

/** Cria o cookie de sessão assinado após o login com sucesso. */
export async function createSession(actorName: string) {
  const token = await new SignJWT({ actorName })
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

/** Lê e valida a sessão atual. Retorna null se não houver sessão ou se for inválida/expirada. */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.actorName !== "string") return null;
    return { actorName: payload.actorName };
  } catch {
    return null;
  }
}

/** Usada nas server actions como segunda camada de proteção (além do proxy). */
export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new Error("Sessão inválida ou expirada. Faça login novamente.");
  }
  return session;
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export { COOKIE_NAME as SESSION_COOKIE_NAME };
