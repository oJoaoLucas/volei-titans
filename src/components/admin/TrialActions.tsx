"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowCounterClockwise, Check, Trash, UserPlus, WhatsappLogo, X } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { ScheduleTrialDialog } from "@/components/admin/ScheduleTrialDialog";
import { deleteTrialAction, setTrialStatusAction } from "@/app/admin/(protected)/experimentais/actions";
import type { TrialRequest } from "@/lib/types";
import { phoneToWhatsappDigits } from "@/lib/utils/format";

const SIGNUP_URL = "https://inscricao.voleititansararas.com.br";

/** "Quero ficar": a pessoa mesma preenche a ficha pelo celular (sem nome nem telefone no link). */
function fichaWhatsappUrl(trial: TrialRequest) {
  const firstName = trial.full_name.trim().split(/\s+/)[0];
  const text = `Oi, ${firstName}! Que bom que vc quer ficar no Titans 🏐\n\nPreenche sua ficha de inscrição aqui: ${SIGNUP_URL}\n\nQuando a comissão aprovar, vc recebe o acesso à sua área no sistema.`;
  return `https://wa.me/${phoneToWhatsappDigits(trial.phone)}?text=${encodeURIComponent(text)}`;
}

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
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="whatsapp">
          <a href={fichaWhatsappUrl(trial)} target="_blank" rel="noopener noreferrer">
            <WhatsappLogo className="size-5" weight="fill" /> Quero ficar: mandar ficha
          </a>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/admin/atletas/novo?experimental=${trial.id}`}>
            <UserPlus className="size-5" weight="bold" /> Cadastrar eu mesmo
          </Link>
        </Button>
      </div>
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
