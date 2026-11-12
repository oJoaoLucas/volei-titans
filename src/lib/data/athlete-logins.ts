import "server-only";
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type AthleteLogin = {
  athlete_id: string;
  password_hash: string | null;
  temp_password_hash: string | null;
  temp_created_at: string | null;
  temp_expires_at: string | null;
  must_change: boolean;
  session_version: number;
  last_login_at: string | null;
  password_changed_at: string | null;
};

/** Situação do acesso, do jeito que a comissão precisa ver na lista. */
export type AccessStatus =
  | { kind: "sem_acesso" }
  | { kind: "provisoria"; expiresAt: string; expired: boolean }
  | { kind: "ativo"; lastLoginAt: string | null };

const TEMP_HOURS = 72;
const BCRYPT_COST = 10;
// sem 0/o, 1/l/i: a senha é digitada no celular a partir de uma mensagem
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** Senha provisória fácil de digitar e difícil de adivinhar: titans- + 6 caracteres (~887 milhões de opções). */
export function generateTempPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  // 256 não é múltiplo de 31: descarta o viés refazendo os bytes acima de 247 (8 × 31 = 248)
  let out = "";
  for (let i = 0; i < 6; i++) {
    let b = bytes[i];
    while (b >= 248) b = crypto.getRandomValues(new Uint8Array(1))[0];
    out += ALPHABET[b % ALPHABET.length];
  }
  return `titans-${out}`;
}

export async function getAthleteLogin(athleteId: string): Promise<AthleteLogin | null> {
  const { data, error } = await supabaseAdmin.from("athlete_logins").select("*").eq("athlete_id", athleteId).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as AthleteLogin | null) ?? null;
}

export function accessStatus(login: AthleteLogin | null | undefined, now = Date.now()): AccessStatus {
  if (!login) return { kind: "sem_acesso" };
  if (login.password_hash && !login.must_change) return { kind: "ativo", lastLoginAt: login.last_login_at };
  if (login.temp_password_hash && login.temp_expires_at) {
    return { kind: "provisoria", expiresAt: login.temp_expires_at, expired: Date.parse(login.temp_expires_at) < now };
  }
  return { kind: "sem_acesso" };
}

/** Logins de vários atletas de uma vez (para a lista do painel). */
export async function listAthleteLogins(): Promise<Map<string, AthleteLogin>> {
  const { data, error } = await supabaseAdmin.from("athlete_logins").select("*");
  if (error) throw new Error(error.message);
  return new Map((data as AthleteLogin[]).map((l) => [l.athlete_id, l]));
}

/**
 * Gera uma senha provisória nova: a anterior (provisória ou definitiva) para de valer e todas as sessões
 * abertas desse atleta caem. Devolve a senha em texto UMA vez, para a comissão mandar no WhatsApp.
 */
export async function issueTempPassword(athleteId: string, createdBy: string): Promise<{ password: string; expiresAt: string }> {
  const password = generateTempPassword();
  const hash = await bcrypt.hash(password, BCRYPT_COST);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + TEMP_HOURS * 3600_000).toISOString();
  const current = await getAthleteLogin(athleteId);

  const values = {
    athlete_id: athleteId,
    password_hash: null,
    temp_password_hash: hash,
    temp_created_at: now.toISOString(),
    temp_expires_at: expiresAt,
    must_change: true,
    session_version: (current?.session_version ?? 0) + 1,
    created_by: createdBy,
    updated_at: now.toISOString(),
  };
  const { error } = await supabaseAdmin.from("athlete_logins").upsert(values, { onConflict: "athlete_id" });
  if (error) throw new Error(error.message);
  return { password, expiresAt };
}

/** Confere a senha digitada. Aceita a definitiva ou a provisória ainda válida. */
export async function checkAthletePassword(
  login: AthleteLogin,
  password: string
): Promise<"definitiva" | "provisoria" | null> {
  if (login.password_hash && (await bcrypt.compare(password, login.password_hash))) return "definitiva";
  if (
    login.temp_password_hash &&
    login.temp_expires_at &&
    Date.parse(login.temp_expires_at) > Date.now() &&
    (await bcrypt.compare(password, login.temp_password_hash))
  ) {
    return "provisoria";
  }
  return null;
}

export async function markLogin(athleteId: string) {
  const { error } = await supabaseAdmin
    .from("athlete_logins")
    .update({ last_login_at: new Date().toISOString() })
    .eq("athlete_id", athleteId);
  if (error) throw new Error(error.message);
}

/** Grava a senha definitiva e apaga a provisória (uso único). Mantém a versão da sessão atual. */
export async function setOwnPassword(athleteId: string, newPassword: string) {
  const hash = await bcrypt.hash(newPassword, BCRYPT_COST);
  const now = new Date().toISOString();
  const { error } = await supabaseAdmin
    .from("athlete_logins")
    .update({
      password_hash: hash,
      temp_password_hash: null,
      temp_created_at: null,
      temp_expires_at: null,
      must_change: false,
      password_changed_at: now,
      updated_at: now,
    })
    .eq("athlete_id", athleteId);
  if (error) throw new Error(error.message);
}

/** Tira o acesso: apaga senhas e derruba as sessões (o atleta precisa de senha nova da comissão). */
export async function revokeAccess(athleteId: string) {
  const current = await getAthleteLogin(athleteId);
  if (!current) return;
  const { error } = await supabaseAdmin
    .from("athlete_logins")
    .update({
      password_hash: null,
      temp_password_hash: null,
      temp_created_at: null,
      temp_expires_at: null,
      must_change: true,
      session_version: current.session_version + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("athlete_id", athleteId);
  if (error) throw new Error(error.message);
}
