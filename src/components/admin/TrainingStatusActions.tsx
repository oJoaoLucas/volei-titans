"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowCounterClockwise, Prohibit } from "@phosphor-icons/react/dist/ssr";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Button } from "@/components/ui/button";
import { cancelTrainingAction, reopenTrainingAction } from "@/app/admin/(protected)/chamada/[id]/actions";

/** Ações da chamada: reabrir (se já feita) e cancelar (apaga a chamada e as presenças marcadas). */
export function TrainingStatusActions({ trainingId, closed, dateLabel }: { trainingId: string; closed: boolean; dateLabel: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap gap-2">
      {closed && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              try {
                await reopenTrainingAction(trainingId);
                toast.success("Chamada reaberta: voltou para em andamento.");
                router.refresh();
              } catch {
                toast.error("Não deu pra reabrir agora. Tente de novo.");
              }
            })
          }
        >
          <ArrowCounterClockwise className="size-4" weight="bold" /> Reabrir
        </Button>
      )}
      <ConfirmButton
        variant="destructive"
        className="h-10 gap-1.5 px-4 text-sm"
        title="Cancelar essa chamada?"
        description={`Apaga a chamada do dia ${dateLabel} e as presenças que já foram marcadas nela. Ela deixa de existir e não tem volta. Se quiser só continuar depois, use "Continuar depois".`}
        confirmLabel="Cancelar chamada"
        successMessage="Chamada cancelada."
        onConfirm={async () => {
          const { date } = await cancelTrainingAction(trainingId);
          router.push(date ? `/admin/chamada?data=${date}` : "/admin/chamada");
        }}
      >
        <Prohibit className="size-4" weight="bold" /> Cancelar chamada
      </ConfirmButton>
    </div>
  );
}
