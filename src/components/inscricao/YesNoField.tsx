"use client";

import { useId, useState } from "react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "cn";

/** Pergunta sim/não com campo de detalhe que só aparece quando a resposta é "sim". */
export function YesNoField({
  name,
  question,
  defaultChecked = false,
  defaultDescription,
}: {
  name: string;
  question: string;
  defaultChecked?: boolean;
  defaultDescription?: string | null;
}) {
  const [checked, setChecked] = useState(defaultChecked);
  const id = useId();

  return (
    <div className="flex flex-col gap-2">
      <Label>{question}</Label>
      {/* checkbox real, escondido visualmente, é o que vai no FormData */}
      <input type="checkbox" name={name} checked={checked} onChange={() => {}} hidden readOnly />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setChecked(false)}
          className={cn(
            "flex h-10 flex-1 items-center justify-center rounded-field border border-input text-base font-bold transition-colors",
            !checked && "border-primary bg-primary text-primary-foreground"
          )}
        >
          Não
        </button>
        <button
          type="button"
          onClick={() => setChecked(true)}
          className={cn(
            "flex h-10 flex-1 items-center justify-center rounded-field border border-input text-base font-bold transition-colors",
            checked && "border-primary bg-primary text-primary-foreground"
          )}
        >
          Sim
        </button>
      </div>
      {checked && (
        <div className="reveal flex flex-col gap-2">
          <Label htmlFor={id}>Qual?</Label>
          <Textarea id={id} name={`${name}_desc`} defaultValue={defaultDescription ?? ""} required />
        </div>
      )}
    </div>
  );
}
