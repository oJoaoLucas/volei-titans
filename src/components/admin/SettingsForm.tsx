"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { updateSettingsAction, type SettingsFormState } from "@/app/admin/(protected)/configuracoes/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Panel } from "@/components/admin/Panel";
import type { Settings } from "@/lib/types";

const initialState: SettingsFormState = { error: null, ok: false };

export function SettingsForm({ settings }: { settings: Settings }) {
  const [state, formAction, isPending] = useActionState(updateSettingsAction, initialState);

  useEffect(() => {
    if (state.ok) toast.success("Salvo!");
  }, [state.ok]);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <Panel title="Mensalidade padrão">
        <p className="mb-4 text-muted-foreground">
          Vale para quem não tem valor ou dia combinado. Se um atleta tem valor ou vencimento próprio na ficha, o dele
          prevalece. Mudar aqui não altera mensalidades que já foram geradas, só as próximas.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="fee_amount">Valor da mensalidade (R$)</Label>
            <Input
              id="fee_amount"
              name="fee_amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              defaultValue={settings.fee_amount}
              required
              aria-describedby="fee_amount-hint"
            />
            <p id="fee_amount-hint" className="text-sm text-muted-foreground">Ex: 50,00</p>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="due_day">Dia do vencimento</Label>
            <Input
              id="due_day"
              name="due_day"
              type="number"
              inputMode="numeric"
              min={1}
              max={28}
              defaultValue={settings.due_day}
              required
              aria-describedby="due_day-hint"
            />
            <p id="due_day-hint" className="text-sm text-muted-foreground">De 1 a 28, todo mês.</p>
          </div>
        </div>
      </Panel>

      <Panel title="Presença mínima">
        <div className="flex flex-col gap-2 sm:max-w-xs">
          <Label htmlFor="min_attendance_pct">Presença mínima (%)</Label>
          <Input
            id="min_attendance_pct"
            name="min_attendance_pct"
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            defaultValue={settings.min_attendance_pct}
            required
            aria-describedby="min_attendance_pct-hint"
          />
          <p id="min_attendance_pct-hint" className="text-sm text-muted-foreground">
            Abaixo disso, a presença do atleta aparece em vermelho nos relatórios e ele entra na lista de quem chamar.
          </p>
        </div>
      </Panel>

      {state.error && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-base font-semibold text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={isPending} className="sm:w-fit sm:px-10">
        {isPending ? "Salvando..." : "Salvar configurações"}
      </Button>
    </form>
  );
}
