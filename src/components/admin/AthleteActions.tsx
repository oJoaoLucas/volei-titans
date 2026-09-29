"use client";

import { useRouter } from "next/navigation";
import { Check, UserCheck, UserMinus, WhatsappLogo, X } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import {
  approveAthleteAction,
  rejectAthleteAction,
  setAthleteStatusAction,
} from "@/app/admin/(protected)/atletas/[id]/actions";
import { whatsappChamarInscricao } from "@/lib/utils/whatsapp";
import type { Athlete } from "@/lib/types";

export function AthleteActions({ athlete, whatsapp = true }: { athlete: Athlete; whatsapp?: boolean }) {
  const router = useRouter();

  if (athlete.status === "pendente") {
    return (
      <div className="flex gap-2">
        <ConfirmButton
          variant="default"
          className="flex-1 px-3"
          title="Aprovar esse atleta?"
          description="O cadastro passa a ficar ativo imediatamente."
          confirmLabel="Aprovar"
          successMessage="Atleta aprovado!"
          onConfirm={async () => {
            await approveAthleteAction(athlete.id);
            router.refresh();
          }}
        >
          <Check className="size-5" weight="bold" /> Aprovar
        </ConfirmButton>

        <ConfirmButton
          variant="destructive"
          className={whatsapp ? "px-2.5" : "flex-1 px-2.5"}
          title={`Recusar a inscrição de ${athlete.full_name.split(" ")[0]}?`}
          description="Os dados dessa pessoa são apagados de vez do sistema. Não dá pra desfazer."
          confirmLabel="Recusar e apagar"
          successMessage="Inscrição recusada e dados apagados."
          onConfirm={async () => {
            await rejectAthleteAction(athlete.id);
            router.push("/admin/inscricoes");
            router.refresh();
          }}
        >
          <X className="size-5" weight="bold" /> Recusar
        </ConfirmButton>

        {whatsapp && (
          <Button variant="whatsapp" size="icon" asChild>
            <a
              href={whatsappChamarInscricao(athlete.phone, athlete.full_name.split(" ")[0])}
              target="_blank"
              rel="noreferrer"
              aria-label={`Chamar ${athlete.full_name.split(" ")[0]} no WhatsApp`}
              title="Chamar no WhatsApp"
            >
              <WhatsappLogo className="size-6" weight="fill" />
            </a>
          </Button>
        )}
      </div>
    );
  }

  if (athlete.status === "ativo") {
    return (
      <ConfirmButton
        variant="outline"
        title="Inativar esse atleta?"
        description="Ele deixa de aparecer nas chamadas e mensalidades novas."
        confirmLabel="Inativar"
        successMessage="Atleta inativado."
        onConfirm={async () => {
          await setAthleteStatusAction(athlete.id, "inativo");
          router.refresh();
        }}
      >
        <UserMinus className="size-5" /> Inativar
      </ConfirmButton>
    );
  }

  if (athlete.status === "inativo") {
    return (
      <ConfirmButton
        variant="default"
        title="Reativar esse atleta?"
        confirmLabel="Reativar"
        successMessage="Atleta reativado!"
        onConfirm={async () => {
          await setAthleteStatusAction(athlete.id, "ativo");
          router.refresh();
        }}
      >
        <UserCheck className="size-5" /> Reativar
      </ConfirmButton>
    );
  }

  return null;
}
