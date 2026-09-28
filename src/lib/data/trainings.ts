import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { todayInSaoPaulo } from "@/lib/utils/format";
import type { Attendance, AttendanceStatus, Training } from "@/lib/types";

export async function createTraining(input: {
  date: string;
  category_id: string | null;
  notes: string | null;
}) {
  const { data, error } = await supabaseAdmin
    .from("trainings")
    .insert(input)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Training;
}

export async function updateTraining(
  id: string,
  input: Partial<{ date: string; category_id: string | null; notes: string | null }>
) {
  const { data, error } = await supabaseAdmin
    .from("trainings")
    .update(input)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Training;
}

export async function getTraining(id: string): Promise<Training | null> {
  const { data, error } = await supabaseAdmin
    .from("trainings")
    .select("*, categories(*)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function listTrainings(filters: {
  categoryId?: string | null;
  fromDate?: string;
  toDate?: string;
} = {}): Promise<Training[]> {
  let query = supabaseAdmin
    .from("trainings")
    .select("*, categories(*)")
    .order("date", { ascending: false });

  if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters.fromDate) query = query.gte("date", filters.fromDate);
  if (filters.toDate) query = query.lte("date", filters.toDate);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

export async function listUpcomingTrainings(daysAhead = 7): Promise<Training[]> {
  const today = todayInSaoPaulo();
  // usa meio-dia para não virar o dia por causa de fuso ao somar dias
  const to = new Date(`${today}T12:00:00`);
  to.setDate(to.getDate() + daysAhead);
  const toIso = to.toISOString().slice(0, 10);

  const { data, error } = await supabaseAdmin
    .from("trainings")
    .select("*, categories(*)")
    .gte("date", today)
    .lte("date", toIso)
    .order("date");
  if (error) throw new Error(error.message);
  return data;
}

export async function getTrainingToday(categoryId?: string | null): Promise<Training | null> {
  const today = todayInSaoPaulo();
  let query = supabaseAdmin
    .from("trainings")
    .select("*, categories(*)")
    .eq("date", today)
    .limit(1);
  if (categoryId) query = query.or(`category_id.eq.${categoryId},category_id.is.null`);
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function getAttendanceForTraining(trainingId: string): Promise<Attendance[]> {
  const { data, error } = await supabaseAdmin
    .from("attendance")
    .select("*")
    .eq("training_id", trainingId);
  if (error) throw new Error(error.message);
  return data;
}

export async function saveAttendance(
  trainingId: string,
  entries: { athlete_id: string; status: AttendanceStatus; reason: string | null }[]
) {
  const rows = entries.map((e) => ({ training_id: trainingId, ...e }));
  const { error } = await supabaseAdmin
    .from("attendance")
    .upsert(rows, { onConflict: "training_id,athlete_id" });
  if (error) throw new Error(error.message);
}

export async function countConsecutiveAbsences(athleteId: string): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from("attendance")
    .select("status, trainings!inner(date)")
    .eq("athlete_id", athleteId)
    .limit(30);
  if (error) throw new Error(error.message);

  const rows = data as unknown as { status: AttendanceStatus; trainings: { date: string } }[];
  rows.sort((a, b) => (a.trainings.date < b.trainings.date ? 1 : -1));

  let streak = 0;
  for (const row of rows) {
    if (row.status === "faltou") streak++;
    else break;
  }
  return streak;
}

/** Acha a chamada daquela data + turma; se ainda não existir, cria. */
export async function getOrCreateTraining(date: string, categoryId: string): Promise<Training> {
  const { data: existing, error } = await supabaseAdmin
    .from("trainings")
    .select("*")
    .eq("date", date)
    .eq("category_id", categoryId)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (existing) return existing as Training;

  const { data, error: insertError } = await supabaseAdmin
    .from("trainings")
    .insert({ date, category_id: categoryId, notes: null })
    .select("*")
    .single();
  if (insertError) throw new Error(insertError.message);
  return data as Training;
}

export type AttendanceCounts = { presente: number; faltou: number; justificada: number };

const EMPTY_COUNTS: AttendanceCounts = { presente: 0, faltou: 0, justificada: 0 };

/** Chamadas de um intervalo de datas com a contagem de presença de cada uma. */
export async function listTrainingsWithCounts(params: {
  from: string;
  to: string;
  categoryId?: string | null;
}): Promise<(Training & { counts: AttendanceCounts })[]> {
  let query = supabaseAdmin
    .from("trainings")
    .select("*, categories(*)")
    .gte("date", params.from)
    .lte("date", params.to)
    .order("date", { ascending: false });
  if (params.categoryId) query = query.eq("category_id", params.categoryId);

  const { data: trainings, error } = await query;
  if (error) throw new Error(error.message);
  if (trainings.length === 0) return [];

  const { data: rows, error: attError } = await supabaseAdmin
    .from("attendance")
    .select("training_id, status")
    .in("training_id", trainings.map((t) => t.id));
  if (attError) throw new Error(attError.message);

  const byTraining = new Map<string, AttendanceCounts>();
  for (const r of rows) {
    const c = byTraining.get(r.training_id) ?? { ...EMPTY_COUNTS };
    c[r.status as AttendanceStatus]++;
    byTraining.set(r.training_id, c);
  }

  return (trainings as Training[]).map((t) => ({
    ...t,
    counts: byTraining.get(t.id) ?? { ...EMPTY_COUNTS },
  }));
}

export type AthleteHistoryEntry = {
  date: string;
  status: AttendanceStatus;
  reason: string | null;
  categoryName: string | null;
};

/** Histórico de chamadas de um atleta (mais recentes primeiro). */
export async function getAthleteAttendanceHistory(athleteId: string, limit = 40): Promise<AthleteHistoryEntry[]> {
  const { data, error } = await supabaseAdmin
    .from("attendance")
    .select("status, reason, trainings!inner(date, categories(name))")
    .eq("athlete_id", athleteId)
    .limit(300);
  if (error) throw new Error(error.message);

  type Row = { status: AttendanceStatus; reason: string | null; trainings: { date: string; categories: { name: string } | null } };
  return (data as unknown as Row[])
    .map((r) => ({
      date: r.trainings.date,
      status: r.status,
      reason: r.reason,
      categoryName: r.trainings.categories?.name ?? null,
    }))
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, limit);
}
