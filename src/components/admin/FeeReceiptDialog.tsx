"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Paperclip } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ReceiptInput } from "@/components/admin/ReceiptInput";
import { setFeeReceiptAction } from "@/app/admin/(protected)/mensalidades/actions";

/** Anexar, trocar ou tirar o comprovante de uma mensalidade que já foi paga. `href` é o link do anexo atual. */
export function FeeReceiptDialog({ feeId, firstName, href }: { feeId: string; firstName: string; href: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [isPending, startTransition] = useTransition();

  function send(form: HTMLFormElement, remove: boolean) {
    setError(null);
    const fd = new FormData(form);
    if (remove) fd.set("remove", "1");
    startTransition(async () => {
      const result = await setFeeReceiptAction(feeId, fd);
      if (!result.ok) return setError(result.error ?? "Não deu pra salvar agora.");
      toast.success(remove ? "Comprovante retirado." : "Comprovante salvo!");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setError(null);
          setFormKey((k) => k + 1);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Paperclip className="size-4" /> {href ? "Trocar comprovante" : "Anexar comprovante"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Comprovante de {firstName}</DialogTitle>
        </DialogHeader>
        <form
          key={formKey}
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!isPending && !busy) send(e.currentTarget, false);
          }}
        >
          <ReceiptInput current={href} onBusy={setBusy} />
          {error && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 font-semibold text-destructive">
              {error}
            </p>
          )}
          <DialogFooter className="gap-2">
            {href && (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive"
                disabled={isPending}
                onClick={(e) => send(e.currentTarget.form as HTMLFormElement, true)}
              >
                Tirar comprovante
              </Button>
            )}
            <Button type="submit" disabled={isPending || busy}>
              {isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
