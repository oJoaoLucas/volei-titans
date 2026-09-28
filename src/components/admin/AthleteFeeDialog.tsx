"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus } from "@phosphor-icons/react/dist/ssr";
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
import { createManualFeeAction } from "@/app/admin/(protected)/mensalidades/actions";

/** Lança uma mensalidade (qualquer mês) direto do perfil do atleta. */
export function AthleteFeeDialog({
  athleteId,
  athleteName,
  defaultMonth,
  defaultAmount,
  dueDay,
}: {
  athleteId: string;
  athleteName: string;
  defaultMonth: string; // yyyy-mm
  defaultAmount: number;
  dueDay: number;
}) {
  const router = useRouter();
  const dd = String(dueDay).padStart(2, "0");
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(defaultMonth);
  const [amount, setAmount] = useState(String(defaultAmount));
  const [dueDate, setDueDate] = useState(`${defaultMonth}-${dd}`);
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus className="size-4" /> Lançar mensalidade
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Lançar mensalidade de {athleteName.split(" ")[0]}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="athlete-fee-month">Mês de referência</Label>
            <Input
              id="athlete-fee-month"
              type="month"
              value={month}
              onChange={(e) => {
                setMonth(e.target.value);
                if (e.target.value) setDueDate(`${e.target.value}-${dd}`);
              }}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="athlete-fee-amount">Valor (R$)</Label>
            <Input
              id="athlete-fee-amount"
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="athlete-fee-due">Vencimento</Label>
            <Input id="athlete-fee-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={isPending || !month || !dueDate || !(Number(amount) > 0)}
            onClick={() => {
              startTransition(async () => {
                try {
                  await createManualFeeAction({ athleteId, yyyyMm: month, amount: Number(amount), dueDate });
                  toast.success("Mensalidade lançada!");
                  setOpen(false);
                  router.refresh();
                } catch {
                  toast.error("Esse atleta já tem mensalidade nesse mês.");
                }
              });
            }}
          >
            {isPending ? "Salvando..." : "Lançar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
