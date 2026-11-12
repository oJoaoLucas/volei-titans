import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft, Users } from "@phosphor-icons/react/dist/ssr";
import { getTraining, getAttendanceForTraining } from "@/lib/data/trainings";
import { listActiveAthletesByCategory, listCoaches } from "@/lib/data/athletes";
import { getAthletePhotoUrls } from "@/lib/storage/photos";
import { AttendanceForm } from "@/components/admin/AttendanceForm";
import { EditTrainingDialog } from "@/components/admin/EditTrainingDialog";
import { TrainingStatusActions } from "@/components/admin/TrainingStatusActions";
import { EmptyState } from "@/components/brand/EmptyState";
import { WEEKDAY_NAMES } from "@/lib/utils/format";
import type { AttendanceStatus } from "@/lib/types";

export default async function ChamadaDoDiaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const training = await getTraining(id);
  if (!training) notFound();

  const [athletes, attendance, coaches] = await Promise.all([
    listActiveAthletesByCategory(training.category_id),
    getAttendanceForTraining(id),
    listCoaches(),
  ]);
  const photoUrls = await getAthletePhotoUrls(athletes.map((a) => a.photo_path));

  const initial: Record<string, { status: AttendanceStatus; reason: string | null }> = {};
  for (const a of attendance) {
    initial[a.athlete_id] = { status: a.status, reason: a.reason };
  }

  const [y, m, d] = training.date.split("-").map(Number);
  const weekday = WEEKDAY_NAMES[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const alreadySaved = attendance.length > 0;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <Link
        href={`/admin/chamada?data=${training.date}`}
        className="flex w-fit items-center gap-1 text-sm font-semibold text-primary"
      >
        <CaretLeft className="size-4" weight="bold" /> Voltar pro calendário
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl">
            {weekday}, {String(d).padStart(2, "0")}/{String(m).padStart(2, "0")}/{y}
          </h1>
          <p className="mt-1 text-base font-semibold text-primary">
            {training.categories?.name ?? "Todas as turmas"}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {training.coach?.full_name ? `Técnico: ${training.coach.full_name}` : "Sem técnico marcado"}
          </p>
          <p
            className={`mt-2 inline-flex rounded-full px-3 py-1 text-sm font-bold ${training.closed_at ? "bg-success/15 text-success" : "bg-gold/25 text-gold-text"}`}
          >
            {training.closed_at ? "Chamada feita" : "Chamada em andamento"}
          </p>
          {!training.closed_at && (
            <p className="mt-1 text-sm text-muted-foreground">
              Ela só entra nos relatórios quando você tocar em &ldquo;Chamada feita&rdquo;. Dá para sair e continuar depois.
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <EditTrainingDialog trainingId={id} date={training.date} coachId={training.coach_athlete_id} coaches={coaches} />
          <TrainingStatusActions
            trainingId={id}
            closed={Boolean(training.closed_at)}
            dateLabel={`${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`}
          />
        </div>
      </div>

      {athletes.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum atleta ativo nessa turma"
          description="Aprove ou cadastre atletas dessa turma para fazer a chamada."
        />
      ) : (
        <AttendanceForm trainingId={id} athletes={athletes} photoUrls={photoUrls} initial={initial} alreadySaved={alreadySaved} closed={Boolean(training.closed_at)} />
      )}
    </div>
  );
}
