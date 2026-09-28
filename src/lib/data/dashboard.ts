import "server-only";
import { countPendingAthletes, listBirthdaysInMonth, listActiveAthletesByCategory } from "@/lib/data/athletes";
import { getTrainingToday, listUpcomingTrainings, countConsecutiveAbsences } from "@/lib/data/trainings";
import { getFeesSummaryForMonth } from "@/lib/data/fees";
import { getMonthlyAttendanceReport } from "@/lib/data/attendance-report";
import { todayInSaoPaulo } from "@/lib/utils/format";

export async function getDashboardData() {
  const today = todayInSaoPaulo();
  const yyyyMm = today.slice(0, 7);
  const month = Number(today.slice(5, 7));
  const day = Number(today.slice(8, 10));

  const [
    todayTraining,
    pendingCount,
    feesSummary,
    { rows: attendanceRows },
    birthdays,
    upcomingTrainings,
    activeAthletes,
  ] = await Promise.all([
    getTrainingToday(null),
    countPendingAthletes(),
    getFeesSummaryForMonth(yyyyMm),
    getMonthlyAttendanceReport(yyyyMm, null),
    listBirthdaysInMonth(month),
    listUpcomingTrainings(7),
    listActiveAthletesByCategory(null),
  ]);

  const pctValues = attendanceRows.map((r) => r.pct).filter((p): p is number => p !== null);
  const avgAttendancePct =
    pctValues.length > 0 ? Math.round(pctValues.reduce((a, b) => a + b, 0) / pctValues.length) : null;

  // alerta de 3 faltas seguidas (limita a checagem pra não estourar em times muito grandes)
  const streaks = await Promise.all(
    activeAthletes.slice(0, 100).map(async (athlete) => ({
      athlete,
      streak: await countConsecutiveAbsences(athlete.id),
    }))
  );
  const athletesOnAlert = streaks.filter((s) => s.streak >= 3).map((s) => s.athlete);

  const birthdaysToday = birthdays.filter((a) => Number(a.birth_date.slice(8, 10)) === day);
  const birthdaysRest = birthdays
    .filter((a) => Number(a.birth_date.slice(8, 10)) !== day)
    .sort((a, b) => a.birth_date.slice(8, 10).localeCompare(b.birth_date.slice(8, 10)));

  return {
    todayTraining,
    pendingCount,
    feesSummary,
    avgAttendancePct,
    athletesOnAlert,
    birthdaysToday,
    birthdaysRest,
    upcomingTrainings,
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
