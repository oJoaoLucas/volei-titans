"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PencilSimple, Plus } from "@phosphor-icons/react/dist/ssr";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ReceiptInput } from "@/components/admin/ReceiptInput";
import { savePaymentAction } from "@/app/admin/(protected)/patrocinadores/actions";
import { FINANCE_METHODS } from "@/lib/finance-labels";
import type { SponsorPayment } from "@/lib/data/finance";
import { todayInSaoPaulo } from "@/lib/utils/format";
import { cn } from "cn";

const toInput = (n: number) => String(n).replace(".", ",");

/** Registra um pagamento do patrocinador ou, com `payment`, edita um que já existe. `receiptHref` é o link do anexo atual. */
export function SponsorPaymentDialog({
  sponsorId,
  payment,
  receiptHref,
}: {
  sponsorId: string;
  payment?: SponsorPayment;
  receiptHref?: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [paidOn, setPaidOn] = useState(payment?.paid_on ?? "");
  const [amount, setAmount] = useState(payment ? toInput(payment.amount) : "");
  const [method, setMethod] = useState(payment?.payment_method ?? "pix");
  const [notes, setNotes] = useState(payment?.notes ?? "");
  const [removeReceipt, setRemoveReceipt] = useState(false);
  // um id por abertura do formulário: se o envio repetir, o banco ignora a segunda gravação
  const [requestId, setRequestId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [formKey, setFormKey] = useState(0);

  function reset() {
    setPaidOn(payment?.paid_on ?? todayInSaoPaulo());
    setAmount(payment ? toInput(payment.amount) : "");
    setMethod(payment?.payment_method ?? "pix");
    setNotes(payment?.notes ?? "");
    setRemoveReceipt(false);
    setError(null);
    setFormKey((k) => k + 1);
  }

  function submit(form: HTMLFormElement) {
    if (!paidOn) return setError("Escolha a data do pagamento.");
    if (!amount.trim()) return setError("Informe o valor.");
    setError(null);
    const fd = new FormData(form);
    fd.set("payment_method", method);
    if (requestId) fd.set("client_request_id", requestId);
    if (removeReceipt) fd.set("remove_receipt", "1");
    startTransition(async () => {
      const result = await savePaymentAction(sponsorId, payment?.id ?? null, fd);
      if (!result.ok) return setError(result.error ?? "Não deu pra salvar agora.");
      if (result.duplicate) toast.info("Esse pagamento já tinha sido salvo.");
      else toast.success(payment ? "Pagamento atualizado!" : "Pagamento registrado!");
      setOpen(false);
      router.refresh();
    });
  }

  const hasReceipt = !!payment?.receipt_path && !removeReceipt;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          if (!payment) setRequestId(crypto.randomUUID());
          reset();
        }
      }}
    >
      <DialogTrigger asChild>
        {payment ? (
          <Button type="button" variant="ghost" size="sm" aria-label="Editar pagamento" title="Editar pagamento">
            <PencilSimple className="size-4" /> Editar
          </Button>
        ) : (
          <Button type="button">
            <Plus className="size-4" weight="bold" /> Registrar pagamento
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{payment ? "Editar pagamento" : "Registrar pagamento"}</DialogTitle>
        </DialogHeader>

        <form
          key={formKey}
          className="flex flex-col gap-3"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!isPending && !busy) submit(e.currentTarget);
          }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pay-date">Data</Label>
              <Input
                id="pay-date"
                name="paid_on"
                type="date"
                className="w-full min-w-0 appearance-none text-left"
                value={paidOn}
                onChange={(e) => setPaidOn(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pay-amount">Valor (R$)</Label>
              <Input
                id="pay-amount"
                name="amount"
                inputMode="decimal"
                autoComplete="off"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Ex: 500,00"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Forma de pagamento</span>
            <div role="radiogroup" aria-label="Forma de pagamento" className="flex flex-wrap gap-1.5">
              {FINANCE_METHODS.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={method === value}
                  onClick={() => setMethod(value)}
                  className={cn(
                    "h-8 rounded-full px-3 text-sm font-semibold transition-[background-color,color] duration-150",
                    method === value ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/70"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {hasReceipt && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary/40 px-3 py-2">
                {receiptHref ? (
                  <a href={receiptHref} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-primary underline">
                    Ver o comprovante atual
                  </a>
                ) : (
                  <span className="text-sm">Tem comprovante</span>
                )}
                <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => setRemoveReceipt(true)}>
                  Tirar
                </Button>
              </div>
            )}
            {removeReceipt && (
              <p className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
                O comprovante será tirado ao salvar.
                <button type="button" className="font-semibold text-primary underline" onClick={() => setRemoveReceipt(false)}>
                  Desfazer
                </button>
              </p>
            )}
            <ReceiptInput compact label={hasReceipt ? "Trocar o comprovante" : "Comprovante"} onBusy={setBusy} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pay-notes">
              Observação <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Input
              id="pay-notes"
              name="notes"
              value={notes}
              maxLength={500}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: patrocínio de novembro"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 font-semibold text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="submit" disabled={isPending || busy}>
              {isPending ? "Salvando..." : payment ? "Salvar" : "Registrar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
