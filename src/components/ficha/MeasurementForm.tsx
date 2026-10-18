"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FloppyDisk } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  FAT_METHODS,
  FAT_METHOD_LABELS,
  INPUT_FIELDS,
  formatMeasure,
  parseDecimal,
  summarizeMeasurement,
  type FatMethod,
  type InputKey,
} from "@/lib/ficha/medidas";
import { saveMeasurementAction } from "@/app/admin/(protected)/atletas/[id]/ficha/actions";

type FormState = {
  measured_on: string;
  body_fat_method: FatMethod | null;
  notes: string;
  /** o que está digitado em cada campo (texto, aceita vírgula) */
  values: Record<InputKey, string>;
};

const GROUPS = [
  { key: "corpo", title: "Corpo" },
  { key: "alcance", title: "Alcance e salto" },
] as const;

export function MeasurementForm({
  athleteId,
  measurementId,
  initial,
  last,
  carry,
  today,
}: {
  athleteId: string;
  /** null = medição nova */
  measurementId: string | null;
  initial: FormState;
  /** medição anterior, para mostrar "na última" */
  last: Record<InputKey, number | null> | null;
  /** altura e alcance em pé conhecidos, para o IMC e a impulsão saírem mesmo sem digitar de novo */
  carry: { height_cm: number | null; standing_reach_cm: number | null };
  today: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState<FormState>(initial);

  const numbers = useMemo(
    () => Object.fromEntries(INPUT_FIELDS.map((f) => [f.key, parseDecimal(form.values[f.key])])) as Record<InputKey, number | null>,
    [form.values]
  );
  // número inválido (NaN) não entra nas contas ao vivo
  const live = summarizeMeasurement(
    Object.fromEntries(Object.entries(numbers).map(([k, v]) => [k, Number.isNaN(v) ? null : v])) as Record<InputKey, number | null>,
    carry
  );

  function setValue(key: InputKey, value: string) {
    setForm((p) => ({ ...p, values: { ...p.values, [key]: value } }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const wrong = INPUT_FIELDS.find((f) => Number.isNaN(numbers[f.key]));
    if (wrong) {
      toast.error(`${wrong.label}: digite só o número.`);
      return;
    }
    startTransition(async () => {
      const result = await saveMeasurementAction(athleteId, measurementId, {
        measured_on: form.measured_on,
        body_fat_method: numbers.body_fat_pct === null ? null : form.body_fat_method,
        notes: form.notes,
        ...numbers,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(measurementId ? "Medidas atualizadas!" : "Medidas salvas!");
      router.push(`/admin/atletas/${athleteId}/ficha`);
    });
  }

  // cada conta aparece embaixo do campo de onde ela sai
  const computedFor: Partial<Record<InputKey, string | null>> = {
    weight_kg: live.imc !== null ? `IMC ${formatMeasure(live.imc, 1)}` : null,
    body_fat_pct: live.lean_mass_kg !== null ? `Massa magra ${formatMeasure(live.lean_mass_kg, 1, "kg")}` : null,
    attack_reach_cm: live.attack_jump_cm !== null ? `Impulsão ${formatMeasure(live.attack_jump_cm, 0, "cm")}` : null,
    block_reach_cm: live.block_jump_cm !== null ? `Impulsão ${formatMeasure(live.block_jump_cm, 0, "cm")}` : null,
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="rounded-2xl border border-border bg-card p-4 md:p-5">
        <div className="flex max-w-xs flex-col gap-1.5">
          <Label htmlFor="medida-data">Data</Label>
          <Input
            id="medida-data"
            type="date"
            required
            max={today}
            value={form.measured_on}
            onChange={(e) => setForm((p) => ({ ...p, measured_on: e.target.value }))}
            className="appearance-none"
          />
        </div>
        <p className="mt-3 max-w-prose text-sm text-muted-foreground">
          Preencha só o que mediu hoje. Altura e alcance em pé já vêm da última vez, porque quase não mudam.
        </p>
      </div>

      {GROUPS.map((g) => (
        <fieldset key={g.key} className="min-w-0 rounded-2xl border border-border bg-card p-4 md:p-5">
          <legend className="sr-only">{g.title}</legend>
          <h2 className="mb-3 text-3xl" aria-hidden>
            {g.title}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {INPUT_FIELDS.filter((f) => f.group === g.key).map((f) => {
              const before = last?.[f.key];
              const invalid = Number.isNaN(numbers[f.key]);
              return (
                <div key={f.key} className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={`medida-${f.key}`}>
                    {f.label} <span className="font-normal text-muted-foreground">({f.unit})</span>
                  </Label>
                  <Input
                    id={`medida-${f.key}`}
                    inputMode="decimal"
                    autoComplete="off"
                    value={form.values[f.key]}
                    onChange={(e) => setValue(f.key, e.target.value)}
                    aria-invalid={invalid || undefined}
                    aria-describedby={`medida-${f.key}-hint`}
                    placeholder={f.unit === "kg" ? "ex.: 78,5" : f.unit === "%" ? "ex.: 18,5" : "ex.: 180"}
                  />
                  <p id={`medida-${f.key}-hint`} className="min-h-5 text-sm text-muted-foreground">
                    {invalid ? (
                      <span className="text-destructive">Digite só o número.</span>
                    ) : (
                      <>
                        {computedFor[f.key] && <span className="font-bold text-foreground">{computedFor[f.key]}</span>}
                        {computedFor[f.key] && before != null && " · "}
                        {before != null && `${computedFor[f.key] ? "na" : "Na"} última: ${formatMeasure(before, f.decimals, f.unit)}`}
                      </>
                    )}
                  </p>
                  {f.key === "body_fat_pct" && numbers.body_fat_pct !== null && !invalid && (
                    <Select
                      value={form.body_fat_method ?? "none"}
                      onValueChange={(v) => setForm((p) => ({ ...p, body_fat_method: v === "none" ? null : (v as FatMethod) }))}
                    >
                      <SelectTrigger className="w-full" aria-label="Como a gordura foi medida">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Método não informado</SelectItem>
                        {FAT_METHODS.map((m) => (
                          <SelectItem key={m} value={m}>
                            {FAT_METHOD_LABELS[m]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="flex flex-col gap-1.5 rounded-2xl border border-border bg-card p-4 md:p-5">
        <Label htmlFor="medida-obs">Observações (opcional)</Label>
        <Textarea
          id="medida-obs"
          maxLength={500}
          rows={3}
          value={form.notes}
          onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
          placeholder="Ex.: medido depois do treino, balança da academia..."
        />
      </div>

      {/* o salvar sempre à mão enquanto rola */}
      <div className="sticky bottom-3 z-10 flex justify-end rounded-2xl border border-border bg-card/95 p-3 shadow-[0_8px_24px_-8px_rgb(10_13_25/0.25)] backdrop-blur-sm">
        <Button type="submit" disabled={isPending} className="max-sm:w-full">
          <FloppyDisk className="size-5" /> {isPending ? "Salvando..." : measurementId ? "Salvar alterações" : "Salvar medidas"}
        </Button>
      </div>
    </form>
  );
}
