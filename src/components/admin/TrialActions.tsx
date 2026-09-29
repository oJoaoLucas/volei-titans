"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowCounterClockwise, Check, Trash, UserPlus, X } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { ScheduleTrialDialog } from "@/components/admin/ScheduleTrialDialog";
import { deleteTrialAction, setTrialStatusAction } from "@/app/admin/(protected)/experimentais/actions";
import type { TrialRequest } from "@/lib/types";

/** Ações de cada pedido, de acordo com a situação (novo, agendada, compareceu, desistiu). */
export function TrialActions({ trial, today }: { trial: TrialRequest; today: string }) {
  const router = useRouter();
  const firstName = trial.full_name.split(" ")[0];

  const setStatus = (status: string) => async () => {
    await setTrialStatusAction(trial.id, status);
    router.refresh();
  };

  if (trial.status === "novo") {
    return (
      <div className="flex gap-2">
        <ScheduleTrialDialog trial={trial} today={today} label="Agendar" className="flex-1 px-2.5" />
        <ConfirmButton
          variant="destructive"
          className="px-2.5"
          title={`${firstName} não vai fazer a aula?`}
          description="O pedido vai para as encerradas. Dá pra reabrir depois."
          confirmLabel="Encerrar"
          successMessage="Pedido encerrado."
          onConfirm={setStatus("desistiu")}
        >
          <X className="size-5" weight="bold" /> Desistiu
        </ConfirmButton>
      </div>
    );
  }

  if (trial.status === "agendada") {
    return (
      <div className="flex gap-2">
        <ConfirmButton
          variant="success"
          className="flex-1 px-2.5"
          title={`${firstName} compareceu à aula?`}
          confirmLabel="Compareceu"
          successMessage="Aula registrada!"
          onConfirm={setStatus("compareceu")}
        >
          <Check className="size-5" weight="bold" /> Compareceu
        </ConfirmButton>
        <ConfirmButton
          variant="destructive"
          className="px-2.5"
          title={`${firstName} não veio ou desistiu?`}
          description="O pedido vai para as encerradas. Dá pra reabrir depois."
          confirmLabel="Encerrar"
          successMessage="Pedido encerrado."
          onConfirm={setStatus("desistiu")}
        >
          <X className="size-5" weight="bold" /> Faltou
        </ConfirmButton>
      </div>
    );
  }

  if (trial.status === "compareceu") {
    return (
      <Button asChild variant="gold">
        <Link href={`/admin/atletas/novo?experimental=${trial.id}`}>
          <UserPlus className="size-5" weight="bold" /> Cadastrar como atleta
        </Link>
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      onClick={async () => {
        await setStatus("novo")();
        toast.success("Pedido reaberto.");
      }}
    >
      <ArrowCounterClockwise className="size-5" weight="bold" /> Reabrir pedido
    </Button>
  );
}

/** Lixeirinha no canto do bloco, com confirmação. */
export function DeleteTrialButton({ trial }: { trial: TrialRequest }) {
  const router = useRouter();
  return (
    <ConfirmButton
      variant="ghost"
      className="size-10 shrink-0 px-0 text-muted-foreground hover:text-destructive"
      title={`Excluir o pedido de ${trial.full_name.split(" ")[0]}?`}
      description="O pedido some da lista de vez."
      confirmLabel="Excluir"
      successMessage="Pedido excluído."
      onConfirm={async () => {
        await deleteTrialAction(trial.id);
        router.refresh();
      }}
    >
      <Trash className="size-5" aria-label="Excluir pedido" />
    </ConfirmButton>
  );
}
