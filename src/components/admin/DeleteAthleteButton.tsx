"use client";

import { useRouter } from "next/navigation";
import { Trash } from "@phosphor-icons/react/dist/ssr";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteAthleteAction } from "@/app/admin/(protected)/atletas/[id]/actions";

/** Exclui o atleta de vez, depois de uma janela de confirmação. */
export function DeleteAthleteButton({ athleteId, name }: { athleteId: string; name: string }) {
  const router = useRouter();
  const firstName = name.split(" ")[0];

  return (
    <ConfirmButton
      variant="destructive"
      title={`Excluir ${firstName} de vez?`}
      description="Isso apaga o cadastro, a foto, o histórico de presença e as mensalidades desse atleta. Não dá pra desfazer. Se ele só saiu do time, use Inativar."
      confirmLabel="Excluir de vez"
      successMessage="Atleta excluído."
      onConfirm={async () => {
        await deleteAthleteAction(athleteId);
        router.push("/admin/atletas");
        router.refresh();
      }}
    >
      <Trash className="size-5" /> Excluir atleta
    </ConfirmButton>
  );
}
