"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, UserCheck, UserMinus, WhatsappLogo, X } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  approveAthleteAction,
  rejectAthleteAction,
  setAthleteStatusAction,
} from "@/app/admin/(protected)/atletas/[id]/actions";
import { whatsappChamarInscricao } from "@/lib/utils/whatsapp";
import type { Athlete } from "@/lib/types";

export function AthleteActions({ athlete }: { athlete: Athlete }) {
  const router = useRouter();
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [isPending, startTransition] = useTransition();

  if (athlete.status === "pendente") {
    return (
      <div className="flex flex-col gap-2">
        <ConfirmButton
          variant="default"
          title="Aprovar esse atleta?"
          description="O cadastro passa a ficar ativo imediatamente."
          confirmLabel="Aprovar"
          successMessage="Atleta aprovado!"
          onConfirm={async () => {
            await approveAthleteAction(athlete.id);
            router.refresh();
          }}
        >
          <Check className="size-5" /> Aprovar
        </ConfirmButton>

        <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive">
              <X className="size-5" /> Recusar
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Recusar inscrição</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-2">
              <Label htmlFor="reason">Motivo (opcional)</Label>
              <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            <DialogFooter>
              <Button
                variant="destructive"
                disabled={isPending}
                onClick={() => {
                  startTransition(async () => {
                    await rejectAthleteAction(athlete.id, reason || null);
                    toast.success("Inscrição recusada.");
                    setRejectOpen(false);
                    router.refresh();
                  });
                }}
              >
                {isPending ? "Aguarde..." : "Confirmar recusa"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Button variant="whatsapp" asChild>
          <a href={whatsappChamarInscricao(athlete.phone, athlete.full_name.split(" ")[0])} target="_blank" rel="noreferrer">
            <WhatsappLogo className="size-5" /> Chamar no WhatsApp
          </a>
        </Button>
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
