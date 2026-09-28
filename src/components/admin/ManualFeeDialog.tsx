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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createManualFeeAction } from "@/app/admin/(protected)/mensalidades/actions";
import type { Athlete } from "@/lib/types";

export function ManualFeeDialog({
  athletes,
  yyyyMm,
  defaultAmount,
  defaultDueDate,
}: {
  athletes: Athlete[];
  yyyyMm: string;
  defaultAmount: number;
  defaultDueDate: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [athleteId, setAthleteId] = useState("");
  const [amount, setAmount] = useState(String(defaultAmount));
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus className="size-4" /> Lançar avulsa
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Lançar mensalidade avulsa</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>Atleta</Label>
            <Select value={athleteId} onValueChange={setAthleteId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Escolha o atleta" />
              </SelectTrigger>
              <SelectContent>
                {athletes.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="manual-amount">Valor (R$)</Label>
            <Input
              id="manual-amount"
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="manual-due">Vencimento</Label>
            <Input
              id="manual-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={isPending || !athleteId}
            onClick={() => {
              startTransition(async () => {
                try {
                  await createManualFeeAction({
                    athleteId,
                    yyyyMm,
                    amount: Number(amount),
                    dueDate,
                  });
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
