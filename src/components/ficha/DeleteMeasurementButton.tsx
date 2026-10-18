"use client";

import { Trash } from "@phosphor-icons/react/dist/ssr";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteMeasurementAction } from "@/app/admin/(protected)/atletas/[id]/ficha/actions";

export function DeleteMeasurementButton({ athleteId, measurementId, dateLabel }: { athleteId: string; measurementId: string; dateLabel: string }) {
  return (
    <ConfirmButton
      onConfirm={() => deleteMeasurementAction(athleteId, measurementId)}
      title={`Excluir as medidas de ${dateLabel}?`}
      description="Peso, gordura e alcances dessa data somem do histórico e dos gráficos. Não tem volta."
      confirmLabel="Excluir medidas"
      successMessage="Medidas excluídas."
      variant="ghost"
      className="size-10 rounded-full p-0 text-muted-foreground hover:text-destructive"
      label={`Excluir medidas de ${dateLabel}`}
    >
      <Trash className="size-5" />
    </ConfirmButton>
  );
}
