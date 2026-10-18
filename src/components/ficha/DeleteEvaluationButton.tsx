"use client";

import { Trash } from "@phosphor-icons/react/dist/ssr";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteEvaluationAction } from "@/app/admin/(protected)/atletas/[id]/ficha/actions";

export function DeleteEvaluationButton({ athleteId, evaluationId, dateLabel }: { athleteId: string; evaluationId: string; dateLabel: string }) {
  return (
    <ConfirmButton
      onConfirm={() => deleteEvaluationAction(athleteId, evaluationId)}
      title={`Excluir a avaliação de ${dateLabel}?`}
      description="As notas dessa avaliação somem do histórico e dos gráficos. Não tem volta."
      confirmLabel="Excluir avaliação"
      successMessage="Avaliação excluída."
      variant="ghost"
      className="size-10 rounded-full p-0 text-muted-foreground hover:text-destructive"
      label={`Excluir avaliação de ${dateLabel}`}
    >
      <Trash className="size-5" />
    </ConfirmButton>
  );
}
