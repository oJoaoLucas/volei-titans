import "server-only";
import { headers } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Pega o IP do visitante a partir dos headers repassados pela Vercel. */
export async function getClientIp(): Promise<string> {
  const headerList = await headers();
  const forwardedFor = headerList.get("x-forwarded-for");
  if (forwardedFor) return forwardedFor.split(",")[0].trim();
  const realIp = headerList.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "desconhecido";
}

type AttemptsTable = "login_attempts" | "signup_attempts";

/**
 * Bloqueio anti-força-bruta genérico: conta quantas tentativas esse IP fez
 * dentro da janela de tempo. Se estourou o limite, não registra tentativa
 * nova (senão o bloqueio nunca teria fim) e só avisa que está bloqueado.
 */
export async function checkRateLimit(
  table: AttemptsTable,
  ip: string,
  { maxAttempts, windowMinutes }: { maxAttempts: number; windowMinutes: number }
): Promise<{ blocked: boolean; retryAfterMinutes: number }> {
  const since = new Date(Date.now() - windowMinutes * 60_000).toISOString();

  const { count, error } = await supabaseAdmin
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("ip", ip)
    .gte("attempted_at", since);

  if (error) {
    // Se o banco falhar aqui, não travamos o login/inscrição por causa disso.
    console.error(`[rate-limit] falha ao consultar ${table}:`, error.message);
    return { blocked: false, retryAfterMinutes: 0 };
  }

  if ((count ?? 0) >= maxAttempts) {
    return { blocked: true, retryAfterMinutes: windowMinutes };
  }
  return { blocked: false, retryAfterMinutes: 0 };
}

/** Tentativas com mais de 24h não contam para nenhum bloqueio (o maior é de 60 min) e saem da tabela. */
const KEEP_HOURS = 24;

export async function registerAttempt(table: AttemptsTable, ip: string) {
  const { error } = await supabaseAdmin.from(table).insert({ ip });
  if (error) {
    console.error(`[rate-limit] falha ao registrar tentativa em ${table}:`, error.message);
  }
  // limpeza a cada tentativa nova: a tabela não cresce para sempre e não guarda IP à toa (LGPD)
  const cutoff = new Date(Date.now() - KEEP_HOURS * 60 * 60_000).toISOString();
  const { error: cleanupError } = await supabaseAdmin.from(table).delete().lt("attempted_at", cutoff);
  if (cleanupError) {
    console.error(`[rate-limit] falha ao limpar ${table}:`, cleanupError.message);
  }
}
