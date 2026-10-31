import "server-only";
import { countPendingAthletes, listBirthdaysInMonth, listActiveAthletesByCategory } from "@/lib/data/athletes";
import { listOpenTrainings, listTrainingsWithCounts } from "@/lib/data/trainings";
import { listCategories } from "@/lib/data/categories";
import { countNewTrialRequests, countScheduledTrials } from "@/lib/data/trials";
import { listActiveNotices } from "@/lib/data/notices";
import { listUpcomingEvents } from "@/lib/data/events";
import { getFeesSummaryForMonth } from "@/lib/data/fees";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Athlete, AttendanceStatus, Category } from "@/lib/types";
import { todayInSaoPaulo } from "@/lib/utils/format";

type WindowRow = { athlete_id: string; status: AttendanceStatus; training_id: string; trainings: { date: string; category_id: string | null; closed_at: string | null } };

/**
 * Presença dos últimos 60 dias em poucas consultas (treinos + presenças, em páginas de 1000), em vez de
 * uma consulta por turma e por atleta. Daí saem a presença do mês por turma e o alerta de faltas seguidas.
 */
async function loadAttendanceWindow(today: string) {
  const from = new Date(`${today}T12:00:00Z`);
  from.setUTCDate(from.getUTCDate() - 60);
  const fromDate = from.toISOString().slice(0, 10);

  const trainingsQuery = supabaseAdmin.from("trainings").select("id, date, category_id").gte("date", fromDate).lte("date", today).not("closed_at", "is", null);
  const attendance: WindowRow[] = [];
  const fetchAttendance = async () => {
    for (let start = 0; ; start += 1000) {
      const { data, error } = await supabaseAdmin
        .from("attendance")
        .select("athlete_id, status, training_id, trainings!inner(date, category_id, closed_at)")
        .gte("trainings.date", fromDate)
        .lte("trainings.date", today)
        .not("trainings.closed_at", "is", null)
        .range(start, start + 999);
      if (error) throw new Error(error.message);
      attendance.push(...(data as unknown as WindowRow[]));
      if (data.length < 1000) break;
    }
  };

  const [{ data: trainings, error }] = await Promise.all([trainingsQuery, fetchAttendance()]);
  if (error) throw new Error(error.message);
  return { trainings: trainings as { id: string; date: string; category_id: string | null }[], attendance };
}

/** Mesma conta do relatório mensal: presenças / (chamadas da turma no mês - justificadas), média dos atletas da turma. */
function monthlyAttendanceByCategory(
  categories: Category[],
  athletes: Athlete[],
  window: Awaited<ReturnType<typeof loadAttendanceWindow>>,
  yyyyMm: string
) {
  const monthTrainings = window.trainings.filter((t) => t.date.startsWith(yyyyMm));
  const monthAttendance = new Map<string, AttendanceStatus>(); // "treino|atleta" -> situação
  for (const a of window.attendance) {
    if (a.trainings.date.startsWith(yyyyMm)) monthAttendance.set(`${a.training_id}|${a.athlete_id}`, a.status);
  }

  return categories.map((category) => {
    const trainings = monthTrainings.filter((t) => t.category_id === category.id || t.category_id === null);
    const members = athletes.filter((a) => a.categories.some((c) => c.id === category.id));
    const values: number[] = [];
    for (const athlete of members) {
      let presences = 0;
      let justified = 0;
      for (const t of trainings) {
        const status = monthAttendance.get(`${t.id}|${athlete.id}`);
        if (status === "presente") presences++;
        else if (status === "justificada") justified++;
      }
      const denominator = trainings.length - justified;
      if (denominator > 0) values.push(Math.round((presences / denominator) * 100));
    }
    const pct = values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null;
    return { category, pct, sessions: trainings.length };
  });
}

/** Atletas com 3 faltas seguidas nas chamadas mais recentes (justificada ou presença interrompe a sequência). */
function athletesWithAbsenceStreak(athletes: Athlete[], window: Awaited<ReturnType<typeof loadAttendanceWindow>>, min = 3) {
  const byAthlete = new Map<string, { date: string; status: AttendanceStatus }[]>();
  for (const a of window.attendance) {
    const list = byAthlete.get(a.athlete_id) ?? [];
    list.push({ date: a.trainings.date, status: a.status });
    byAthlete.set(a.athlete_id, list);
  }
  return athletes.filter((athlete) => {
    const rows = (byAthlete.get(athlete.id) ?? []).sort((x, y) => (x.date < y.date ? 1 : -1));
    let streak = 0;
    for (const row of rows) {
      if (row.status === "faltou") streak++;
      else break;
    }
    return streak >= min;
  });
}

export async function getDashboardData() {
  const today = todayInSaoPaulo();
  const yyyyMm = today.slice(0, 7);
  const month = Number(today.slice(5, 7));
  const day = Number(today.slice(8, 10));
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();

  const [categories, pendingCount, newTrialCount, scheduledTrialCount, notices, events, feesSummary, birthdays, activeAthletes, todayTrainings, openTrainings] = await Promise.all([
    listCategories({ onlyActive: true }),
    countPendingAthletes(),
    countNewTrialRequests(),
    countScheduledTrials(),
    listActiveNotices(),
    listUpcomingEvents(today),
    getFeesSummaryForMonth(yyyyMm),
    listBirthdaysInMonth(month),
    listActiveAthletesByCategory(null),
    listTrainingsWithCounts({ from: today, to: today }),
    listOpenTrainings(),
  ]);

  // presença do mês por turma e alerta de faltas seguidas, calculados juntos a partir de uma única leitura
  const attendanceWindow = await loadAttendanceWindow(today);
  const perCategory = monthlyAttendanceByCategory(categories, activeAthletes, attendanceWindow, yyyyMm);
  const avgValues = perCategory.map((c) => c.pct).filter((p): p is number => p !== null);
  const avgAttendancePct = avgValues.length ? Math.round(avgValues.reduce((a, b) => a + b, 0) / avgValues.length) : null;
  const athletesOnAlert = athletesWithAbsenceStreak(activeAthletes, attendanceWindow);

  const todayCategories = categories.filter((c) => c.training_days.includes(weekday));
  // fechada = chamada feita; aberta e ainda não fechada = em andamento
  const doneToday = new Set(todayTrainings.filter((t) => t.closed_at).map((t) => t.category_id));
  const inProgressToday = new Set(todayTrainings.filter((t) => !t.closed_at).map((t) => t.category_id));

  const birthdaysToday = birthdays.filter((a) => Number(a.birth_date.slice(8, 10)) === day);
  const birthdaysRest = birthdays
    .filter((a) => Number(a.birth_date.slice(8, 10)) !== day)
    .sort((a, b) => a.birth_date.slice(8, 10).localeCompare(b.birth_date.slice(8, 10)));

  return {
    today,
    weekday,
    categories,
    todayCategories,
    doneToday,
    inProgressToday,
    openTrainings,
    pendingCount,
    newTrialCount,
    scheduledTrialCount,
    notices,
    events,
    feesSummary,
    perCategory,
    avgAttendancePct,
    athletesOnAlert,
    activeAthleteCount: activeAthletes.length,
    birthdaysToday,
    birthdaysRest,
  };
}
