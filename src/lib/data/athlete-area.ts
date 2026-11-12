import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { formatPhoneInput } from "@/lib/utils/format";
import type { MyDataInput } from "@/lib/validation/athlete-area";

export type AttendanceCount = { presente: number; faltou: number; justificada: number; total: number; pct: number | null };

function count(rows: { status: string }[]): AttendanceCount {
  const c = { presente: 0, faltou: 0, justificada: 0 };
  for (const r of rows) {
    if (r.status === "presente" || r.status === "faltou" || r.status === "justificada") c[r.status] += 1;
  }
  const total = c.presente + c.faltou + c.justificada;
  // justificada conta como treino que existiu, mas não como presença
  return { ...c, total, pct: total ? Math.round((c.presente / total) * 100) : null };
}

/**
 * Presença do próprio atleta no mês e no ano, só com chamadas fechadas
 * (chamada em andamento ainda não conta, igual aos relatórios do painel).
 */
export async function getMyAttendance(athleteId: string, today: string) {
  const yearStart = `${today.slice(0, 4)}-01-01`;
  const monthStart = `${today.slice(0, 7)}-01`;
  const { data, error } = await supabaseAdmin
    .from("attendance")
    .select("status, trainings!inner(date, closed_at)")
    .eq("athlete_id", athleteId)
    .gte("trainings.date", yearStart)
    .lte("trainings.date", today)
    .not("trainings.closed_at", "is", null);
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as unknown as { status: string; trainings: { date: string } }[];
  return {
    month: count(rows.filter((r) => r.trainings.date >= monthStart)),
    year: count(rows),
  };
}

/** Atualiza só os campos que o atleta pode mexer sozinho. */
export async function updateMyData(athleteId: string, values: ReturnType<typeof normalize>) {
  const { error } = await supabaseAdmin.from("athletes").update(values).eq("id", athleteId);
  if (error) throw new Error(error.message);
}

export function normalize(v: {
  phone: string;
  email: string | null;
  emergency_name: string;
  emergency_relationship: string | null;
  emergency_phone: string;
}) {
  return {
    // mesmo formato da ficha de inscrição: (19) 99999-9999
    phone: formatPhoneInput(v.phone),
    email: v.email,
    emergency_name: v.emergency_name,
    emergency_relationship: v.emergency_relationship,
    emergency_phone: formatPhoneInput(v.emergency_phone),
  };
}

export type { MyDataInput };

/** Presença entre duas datas (inclui as duas), só com chamadas fechadas. Usada na frequência entre avaliações. */
export async function attendanceBetween(athleteId: string, from: string, to: string): Promise<AttendanceCount> {
  const { data, error } = await supabaseAdmin
    .from("attendance")
    .select("status, trainings!inner(date, closed_at)")
    .eq("athlete_id", athleteId)
    .gte("trainings.date", from)
    .lte("trainings.date", to)
    .not("trainings.closed_at", "is", null);
  if (error) throw new Error(error.message);
  return count((data ?? []) as unknown as { status: string }[]);
}
