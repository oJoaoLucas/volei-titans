"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { updateSettingsAction, type SettingsFormState } from "@/app/admin/(protected)/configuracoes/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Settings } from "@/lib/types";

const initialState: SettingsFormState = { error: null, ok: false };

export function SettingsForm({ settings }: { settings: Settings }) {
  const [state, formAction, isPending] = useActionState(updateSettingsAction, initialState);

  useEffect(() => {
    if (state.ok) toast.success("Salvo!");
  }, [state.ok]);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="fee_amount">Valor da mensalidade (R$)</Label>
        <Input
          id="fee_amount"
          name="fee_amount"
          type="number"
          step="0.01"
          min="0"
          defaultValue={settings.fee_amount}
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="due_day">Dia do vencimento</Label>
        <Input
          id="due_day"
          name="due_day"
          type="number"
          min={1}
          max={28}
          defaultValue={settings.due_day}
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="min_attendance_pct">Presença mínima (%)</Label>
        <Input
          id="min_attendance_pct"
          name="min_attendance_pct"
          type="number"
          min={0}
          max={100}
          defaultValue={settings.min_attendance_pct}
          required
        />
        <p className="text-muted-foreground">Abaixo disso, a presença do atleta aparece em vermelho.</p>
      </div>

      {state.error && (
        <p role="alert" className="text-base font-semibold text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={isPending}>
        {isPending ? "Salvando..." : "Salvar"}
      </Button>
    </form>
  );
}
