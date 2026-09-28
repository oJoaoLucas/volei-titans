"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowCounterClockwise, Trash, WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { EditFeeDialog } from "@/components/admin/EditFeeDialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { markFeePaidAction, markFeeUnpaidAction, deleteFeeAction } from "@/app/admin/(protected)/mensalidades/actions";
import { whatsappCobranca, whatsappRecibo } from "@/lib/utils/whatsapp";
import { MONTH_NAMES } from "@/lib/utils/format";
import type { MonthlyFee } from "@/lib/types";

export function FeeActions({ fee }: { fee: MonthlyFee }) {
  const router = useRouter();
  const athlete = fee.athletes;
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState("pix");
  const [isPending, startTransition] = useTransition();

  if (!athlete) return null;
  const firstName = athlete.full_name.split(" ")[0];
  const monthLabel = MONTH_NAMES[Number(fee.reference_month.slice(5, 7)) - 1];

  const editButton = (
    <EditFeeDialog feeId={fee.id} amount={fee.amount} dueDate={fee.due_date} athleteName={athlete.full_name} />
  );

  const deleteButton = (
    <ConfirmButton
      variant="ghost"
      className="h-10 px-3 text-sm text-destructive"
      title={`Excluir a mensalidade de ${firstName}?`}
      description={
        fee.status === "pago"
          ? "Essa mensalidade já está PAGA. Excluir apaga também o registro do pagamento."
          : "A mensalidade some da lista desse mês."
      }
      confirmLabel="Excluir"
      successMessage="Mensalidade excluída."
      onConfirm={async () => {
        await deleteFeeAction(fee.id);
        router.refresh();
      }}
    >
      <Trash className="size-4" /> Excluir
    </ConfirmButton>
  );

  if (fee.status === "pago") {
    return (
      <div className="flex gap-2">
        <Button variant="whatsapp" size="sm" asChild>
          <a
            href={whatsappRecibo({ phone: athlete.phone, firstName, monthLabel, amount: Number(fee.amount) })}
            target="_blank"
            rel="noreferrer"
          >
            <WhatsappLogo className="size-4" /> Recibo
          </a>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={isPending}
          onClick={() => {
            startTransition(async () => {
              await markFeeUnpaidAction(fee.id);
              toast.success("Pagamento desfeito.");
              router.refresh();
            });
          }}
        >
          <ArrowCounterClockwise className="size-4" /> Desfazer
        </Button>
        {editButton}
        {deleteButton}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="whatsapp" size="sm" asChild>
        <a
          href={whatsappCobranca({ phone: athlete.phone, firstName, monthLabel, amount: Number(fee.amount) })}
          target="_blank"
          rel="noreferrer"
        >
          <WhatsappLogo className="size-4" /> Cobrar
        </a>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button size="sm">Marcar como pago</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar pagamento de {firstName}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label>Forma de pagamento</Label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pix">Pix</SelectItem>
                <SelectItem value="dinheiro">Dinheiro</SelectItem>
                <SelectItem value="cartao">Cartão</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button
              disabled={isPending}
              onClick={() => {
                startTransition(async () => {
                  await markFeePaidAction(fee.id, method);
                  toast.success("Pagamento registrado!");
                  setOpen(false);
                  router.refresh();
                });
              }}
            >
              {isPending ? "Salvando..." : "Confirmar pagamento"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {editButton}
      {deleteButton}
    </div>
  );
}
