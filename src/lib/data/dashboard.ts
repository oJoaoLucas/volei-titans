import "server-only";
import { countPendingAthletes, listBirthdaysInMonth, listActiveAthletesByCategory } from "@/lib/data/athletes";
import { countConsecutiveAbsences, listTrainingsWithCounts } from "@/lib/data/trainings";
import { listCategories } from "@/lib/data/categories";
import { countNewTrialRequests } from "@/lib/data/trials";
import { getFeesSummaryForMonth } from "@/lib/data/fees";
import { getMonthlyAttendanceReport } from "@/lib/data/attendance-report";
import { todayInSaoPaulo } from "@/lib/utils/format";

export async function getDashboardData() {
  const today = todayInSaoPaulo();
  const yyyyMm = today.slice(0, 7);
  const month = Number(today.slice(5, 7));
  const day = Number(today.slice(8, 10));
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();

  const [categories, pendingCount, newTrialCount, feesSummary, birthdays, activeAthletes, todayTrainings] = await Promise.all([
    listCategories({ onlyActive: true }),
    countPendingAthletes(),
    countNewTrialRequests(),
    getFeesSummaryForMonth(yyyyMm),
    listBirthdaysInMonth(month),
    listActiveAthletesByCategory(null),
    listTrainingsWithCounts({ from: today, to: today }),
  ]);

  // presença média por turma no mês
  const perCategory = await Promise.all(
    categories.map(async (category) => {
      const { rows, trainings } = await getMonthlyAttendanceReport(yyyyMm, category.id);
      const values = rows.map((r) => r.pct).filter((p): p is number => p !== null);
      const pct = values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null;
      return { category, pct, sessions: trainings.length };
    })
  );
  const avgValues = perCategory.map((c) => c.pct).filter((p): p is number => p !== null);
  const avgAttendancePct = avgValues.length ? Math.round(avgValues.reduce((a, b) => a + b, 0) / avgValues.length) : null;

  // alerta de 3 faltas seguidas (limita a checagem pra não estourar em times muito grandes)
  const streaks = await Promise.all(
    activeAthletes.slice(0, 100).map(async (athlete) => ({
      athlete,
      streak: await countConsecutiveAbsences(athlete.id),
    }))
  );
  const athletesOnAlert = streaks.filter((s) => s.streak >= 3).map((s) => s.athlete);

  const todayCategories = categories.filter((c) => c.training_days.includes(weekday));
  const doneToday = new Set(
    todayTrainings
      .filter((t) => t.counts.presente + t.counts.faltou + t.counts.justificada > 0)
      .map((t) => t.category_id)
  );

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
    pendingCount,
    newTrialCount,
    feesSummary,
    perCategory,
    avgAttendancePct,
    athletesOnAlert,
    activeAthleteCount: activeAthletes.length,
    birthdaysToday,
    birthdaysRest,
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
