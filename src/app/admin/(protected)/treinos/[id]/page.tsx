import { notFound } from "next/navigation";
import { getTraining, getAttendanceForTraining } from "@/lib/data/trainings";
import { listActiveAthletesByCategory } from "@/lib/data/athletes";
import { getAthletePhotoUrl } from "@/lib/storage/photos";
import { AttendanceForm } from "@/components/admin/AttendanceForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { cancelTrainingAction } from "@/app/admin/(protected)/treinos/actions";
import { Ban } from "lucide-react";
import { EmptyState } from "@/components/brand/EmptyState";
import { Users } from "lucide-react";
import { formatDate } from "@/lib/utils/format";
import type { AttendanceStatus } from "@/lib/types";

export default async function ChamadaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const training = await getTraining(id);
  if (!training) notFound();

  const [athletes, attendance] = await Promise.all([
    listActiveAthletesByCategory(training.category_id),
    getAttendanceForTraining(id),
  ]);
  const photoUrls = await Promise.all(athletes.map((a) => getAthletePhotoUrl(a.photo_path)));

  const initial: Record<string, { status: AttendanceStatus; reason: string | null }> = {};
  for (const a of attendance) {
    initial[a.athlete_id] = { status: a.status, reason: a.reason };
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl">Chamada</h1>
          <p className="text-muted-foreground">
            {formatDate(training.date)} · {training.categories?.name ?? "Todas as categorias"}
          </p>
        </div>
        {!training.canceled && (
          <ConfirmButton
            variant="outline"
            title="Cancelar esse treino?"
            description="Ele não entra mais no cálculo de presença."
            confirmLabel="Cancelar treino"
            successMessage="Treino cancelado."
            onConfirm={cancelTrainingAction.bind(null, id)}
          >
            <Ban className="size-4" /> Cancelar
          </ConfirmButton>
        )}
      </div>

      {athletes.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum atleta ativo nessa categoria"
          description="Cadastre ou ative atletas dessa categoria para fazer a chamada."
        />
      ) : (
        <AttendanceForm
          trainingId={id}
          athletes={athletes}
          photoUrls={photoUrls}
          initial={initial}
        />
      )}
    </div>
  );
}
