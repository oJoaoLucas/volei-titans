"use client";

import { Trash } from "@phosphor-icons/react/dist/ssr";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteTrainingAction } from "@/app/admin/(protected)/chamada/[id]/actions";

/** Exclui uma chamada antiga (com confirmação). Mostra na pergunta o que vai ser apagado. */
export function DeleteTrainingButton({
  id,
  turma,
  dateLabel,
  presences,
}: {
  id: string;
  turma: string;
  dateLabel: string;
  /** quantas presenças já estavam marcadas nessa chamada */
  presences: number;
}) {
  return (
    <ConfirmButton
      variant="ghost"
      className="h-11 w-11 shrink-0 px-0 text-muted-foreground hover:text-destructive"
      label={`Excluir a chamada de ${turma}, ${dateLabel}`}
      title="Excluir essa chamada?"
      description={`Apaga a chamada de ${turma} do dia ${dateLabel}${presences > 0 ? ` e as ${presences} presenças marcadas nela` : ""}. Isso muda os relatórios e não tem volta. Se só a data estiver errada, use Editar chamada.`}
      confirmLabel="Excluir chamada"
      successMessage="Chamada excluída."
      onConfirm={() => deleteTrainingAction(id)}
    >
      <Trash className="size-5" />
    </ConfirmButton>
  );
}
