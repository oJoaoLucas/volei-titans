import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { listActiveAthletesByCategory } from "@/lib/data/athletes";
import type { Athlete, AttendanceStatus, Training } from "@/lib/types";

export type AttendanceCell = AttendanceStatus | null;

export type AthleteAttendanceRow = {
  athlete: Athlete;
  cells: Record<string, AttendanceCell>; // training_id -> status
  presences: number;
  absences: number;
  justified: number;
  pct: number | null; // null quando não dá pra calcular (sem treinos)
  absenceStreak: number; // faltas seguidas mais recentes no período
};

export async function getMonthlyAttendanceReport(
  yyyyMm: string,
  categoryId: string | null
): Promise<{ trainings: Training[]; rows: AthleteAttendanceRow[] }> {
  const from = `${yyyyMm}-01`;
  const [year, month] = yyyyMm.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  const to = `${yyyyMm}-${String(lastDay).padStart(2, "0")}`;

  let trainingsQuery = supabaseAdmin
    .from("trainings")
    .select("*")
    .gte("date", from)
    .lte("date", to)
    .not("closed_at", "is", null) // chamada em andamento ainda não vale para o relatório
    .order("date");
  if (categoryId) trainingsQuery = trainingsQuery.or(`category_id.eq.${categoryId},category_id.is.null`);

  const { data: trainings, error: trainingsError } = await trainingsQuery;
  if (trainingsError) throw new Error(trainingsError.message);

  const athletes = await listActiveAthletesByCategory(categoryId);

  const trainingIds = (trainings ?? []).map((t) => t.id);
  let attendance: { training_id: string; athlete_id: string; status: AttendanceStatus }[] = [];
  if (trainingIds.length > 0) {
    const { data, error } = await supabaseAdmin
      .from("attendance")
      .select("training_id, athlete_id, status")
      .in("training_id", trainingIds);
    if (error) throw new Error(error.message);
    attendance = data;
  }

  const rows: AthleteAttendanceRow[] = athletes.map((athlete) => {
    const cells: Record<string, AttendanceCell> = {};
    let presences = 0;
    let absences = 0;
    let justified = 0;

    for (const training of trainings as Training[]) {
      const entry = attendance.find(
        (a) => a.training_id === training.id && a.athlete_id === athlete.id
      );
      cells[training.id] = entry?.status ?? null;
      if (entry?.status === "presente") presences++;
      else if (entry?.status === "faltou") absences++;
      else if (entry?.status === "justificada") justified++;
    }

    const denominator = (trainings?.length ?? 0) - justified;
    const pct = denominator > 0 ? Math.round((presences / denominator) * 100) : null;

    let absenceStreak = 0;
    for (const training of [...(trainings as Training[])].reverse()) {
      const st = cells[training.id];
      if (st === "faltou") absenceStreak++;
      else if (st === "presente") break;
    }

    return { athlete, cells, presences, absences, justified, pct, absenceStreak };
  });

  return { trainings: (trainings as Training[]) ?? [], rows };
}
