"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PencilSimple } from "@phosphor-icons/react/dist/ssr";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateFeeAction } from "@/app/admin/(protected)/mensalidades/actions";

/** Edita valor e data de vencimento de uma mensalidade já gerada. */
export function EditFeeDialog({
  feeId,
  amount,
  dueDate,
  athleteName,
}: {
  feeId: string;
  amount: string | number;
  dueDate: string;
  athleteName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(String(amount));
  const [due, setDue] = useState(dueDate);
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="h-10 px-3 text-sm">
          <PencilSimple className="size-4" /> Editar
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar mensalidade de {athleteName.split(" ")[0]}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`fee-amount-${feeId}`}>Valor (R$)</Label>
            <Input
              id={`fee-amount-${feeId}`}
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`fee-due-${feeId}`}>Vencimento</Label>
            <Input id={`fee-due-${feeId}`} type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={isPending || !(Number(value) > 0) || !due}
            onClick={() => {
              startTransition(async () => {
                try {
                  await updateFeeAction(feeId, { amount: Number(value), dueDate: due });
                  toast.success("Salvo!");
                  setOpen(false);
                  router.refresh();
                } catch {
                  toast.error("Não deu pra salvar agora.");
                }
              });
            }}
          >
            {isPending ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
