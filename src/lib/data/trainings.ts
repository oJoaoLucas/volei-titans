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
  input: Partial<{ date: string; category_id: string | null; notes: string | null; canceled: boolean }>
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
  includeCanceled?: boolean;
} = {}): Promise<Training[]> {
  let query = supabaseAdmin
    .from("trainings")
    .select("*, categories(*)")
    .order("date", { ascending: false });

  if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters.fromDate) query = query.gte("date", filters.fromDate);
  if (filters.toDate) query = query.lte("date", filters.toDate);
  if (!filters.includeCanceled) query = query.eq("canceled", false);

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
    .eq("canceled", false)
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
    .eq("canceled", false)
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
    .select("status, trainings!inner(date, canceled)")
    .eq("athlete_id", athleteId)
    .eq("trainings.canceled", false)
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
