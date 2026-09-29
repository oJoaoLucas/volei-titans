"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { CategoryTiles, Field, FormSection } from "@/components/inscricao/form-parts";
import type { AthleteActionState } from "@/components/inscricao/AthleteForm";
import { formatPhoneInput } from "@/lib/utils/format";
import type { Category } from "@/lib/types";

/** Pedido de aula experimental: só nome, WhatsApp e turma. A equipe chama depois. */
export function TrialForm({
  categories,
  action,
}: {
  categories: Category[];
  action: (prev: AthleteActionState, formData: FormData) => Promise<AthleteActionState>;
}) {
  const [state, formAction, isPending] = useActionState(action, { error: null, ok: false });
  const [, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const [phone, setPhone] = useState("");

  // chama a action na mão (e não via <form action>) para o React não limpar os campos quando dá erro
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);
    startTransition(() => {
      formAction(formData);
    });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-10">
      {/* honeypot: invisível para pessoas, robôs costumam preencher todo campo */}
      <div aria-hidden="true" className="absolute -left-[9999px]" tabIndex={-1}>
        <label>
          Deixe em branco
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <FormSection
        title="Aula experimental"
        hint="Deixe seu nome e WhatsApp. A equipe do Titans entra em contato para combinar o dia da sua aula."
      >
        <Field label="Nome completo" htmlFor="trial_full_name">
          <Input id="trial_full_name" name="full_name" required autoComplete="name" />
        </Field>
        <Field label="WhatsApp" htmlFor="trial_phone">
          <Input
            id="trial_phone"
            name="phone"
            required
            inputMode="numeric"
            placeholder="(19) 99999-9999"
            autoComplete="tel-national"
            value={phone}
            onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
          />
        </Field>
      </FormSection>

      {categories.length > 0 && (
        <FormSection
          title="Turma de interesse"
          hint="Marque a que você quer experimentar. Se não souber, deixe em branco que a equipe ajuda."
        >
          <CategoryTiles categories={categories} />
        </FormSection>
      )}

      <label className="flex cursor-pointer items-start gap-3 border-y border-border py-3.5">
        <Checkbox name="consent_contact" required className="mt-0.5" />
        <span className="leading-snug">
          Autorizo a equipe do Titans Araras a entrar em contato comigo pelo WhatsApp e concordo com a{" "}
          <a href="/privacidade" target="_blank" rel="noreferrer" className="font-semibold text-gold underline">
            Política de privacidade
          </a>
          .
        </span>
      </label>

      {state.error && (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-base font-semibold text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" variant="gold" className="w-full" disabled={isPending}>
        {isPending ? "Enviando..." : "Pedir aula experimental"}
      </Button>
    </form>
  );
}
