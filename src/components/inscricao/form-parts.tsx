"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { TERMO_PARAGRAFOS, TERMO_TITULO } from "@/lib/terms";
import { cn } from "cn";
import type { Category } from "@/lib/types";

type Icon = React.ComponentType<{ className?: string; weight?: "duotone" | "regular" | "bold" | "fill" }>;

export function FormSection({
  id,
  title,
  hint,
  icon: Icon,
  children,
}: {
  id?: string;
  title: string;
  hint?: string;
  icon?: Icon;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="flex scroll-mt-24 flex-col gap-4">
      <div>
        <h2 className="flex items-center gap-2.5 text-3xl md:text-4xl">
          {Icon && <Icon className="size-6 shrink-0 text-gold md:size-7" weight="duotone" />}
          {title}
        </h2>
        {hint && <p className="mt-1 text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/** Campo com nome sempre visível e mensagem de erro logo abaixo. */
export function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    // min-w-0: item de grid não encolhe sozinho; sem isso um campo largo estica a coluna além da tela
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="animate-in fade-in text-sm font-semibold text-destructive duration-200">
          {error}
        </p>
      )}
    </div>
  );
}

/** Turmas como blocos marcáveis (checkbox), usados na ficha e no pedido de aula experimental. */
export function CategoryTiles({ categories, defaultIds = [] }: { categories: Category[]; defaultIds?: string[] }) {
  return (
    <div className="grid gap-2.5 md:grid-cols-2">
      {categories.map((c) => (
        <label
          key={c.id}
          className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-input px-3.5 py-2.5 transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.98] has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/15"
        >
          <Checkbox name="category_ids" value={c.id} defaultChecked={defaultIds.includes(c.id)} />
          <span className="text-base leading-tight font-semibold">{c.name}</span>
        </label>
      ))}
    </div>
  );
}

/** Tamanho do uniforme em botões (em vez de lista suspensa). O valor vai num campo escondido. */
export function UniformChips({
  options,
  defaultValue,
  required,
  onChange,
}: {
  options: readonly string[];
  defaultValue?: string | null;
  required?: boolean;
  onChange?: () => void;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  return (
    <div id="uniform_size" role="radiogroup" aria-label="Tamanho do uniforme" aria-required={required} className="flex flex-wrap gap-2">
      <input type="hidden" name="uniform_size" value={value} />
      {options.map((size) => {
        const selected = value === size;
        return (
          <button
            key={size}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => {
              // sem obrigatoriedade (painel), tocar de novo desmarca
              setValue(selected && !required ? "" : size);
              onChange?.();
            }}
            className={cn(
              "flex h-11 min-w-12 items-center justify-center rounded-xl border px-3.5 text-base font-bold transition-[transform,background-color,border-color,color] duration-150 ease-out active:scale-95",
              selected ? "border-gold bg-gold text-gold-foreground" : "border-input hover:border-muted-foreground/60"
            )}
          >
            {size}
          </button>
        );
      })}
    </div>
  );
}

/** Aceite do termo com o texto completo numa janela, sem ocupar a página. */
export function TermsAccept({ name, error }: { name: string; error?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="flex cursor-pointer items-start gap-3 py-3.5">
        <Checkbox name={name} required className="mt-0.5" />
        <span className="leading-snug">
          Li e aceito o <strong>Termo de Responsabilidade</strong> e assumo os riscos da prática esportiva.{" "}
          <TermsDialog />
        </span>
      </label>
      {error && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function TermsDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="font-semibold text-gold underline" onClick={(e) => e.stopPropagation()}>
          Ver termo completo
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{TERMO_TITULO}</DialogTitle>
        </DialogHeader>
        <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto pr-1 text-sm leading-relaxed text-muted-foreground">
          {TERMO_PARAGRAFOS.map((paragraph, i) => (
            <p key={i}>
              <span className="font-semibold text-foreground">{i + 1}.</span> {paragraph}
            </p>
          ))}
        </div>
        <p className="text-sm">
          <a href="/termos" target="_blank" rel="noreferrer" className="font-semibold text-primary underline">
            Abrir os Termos de uso
          </a>
          {" · "}
          <a href="/privacidade" target="_blank" rel="noreferrer" className="font-semibold text-primary underline">
            Política de privacidade
          </a>
        </p>
      </DialogContent>
    </Dialog>
  );
}
