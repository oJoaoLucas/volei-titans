"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { CircleNotch, UsersThree, Volleyball } from "@phosphor-icons/react/dist/ssr";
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
  defaultCategoryIds = [],
  action,
}: {
  categories: Category[];
  /** turma já marcada quando a pessoa vem de um link da landing (?turma=<id>) */
  defaultCategoryIds?: string[];
  action: (prev: AthleteActionState, formData: FormData) => Promise<AthleteActionState>;
}) {
  const [state, formAction, isPending] = useActionState(action, { error: null, ok: false });
  const [, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const submittingRef = useRef(false);
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function check(form: HTMLFormElement) {
    const data = new FormData(form);
    const found: Record<string, string> = {};
    if (String(data.get("full_name") ?? "").trim().length < 3) found.trial_full_name = "Informe seu nome completo.";
    if (String(data.get("phone") ?? "").replace(/\D/g, "").length < 10) found.trial_phone = "Informe seu WhatsApp com DDD.";
    if (!data.get("consent_contact")) found.consent_contact = "Para continuar, autorize o contato pelo WhatsApp.";
    return found;
  }

  // chama a action na mão (e não via <form action>) para o React não limpar os campos quando dá erro
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formRef.current || submittingRef.current) return;
    const found = check(formRef.current);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      const el = document.getElementById(first) ?? document.querySelector<HTMLElement>(`[name="${first}"]`);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.focus({ preventScroll: true });
      return;
    }
    const formData = new FormData(formRef.current);
    submittingRef.current = true;
    startTransition(async () => {
      try {
        await formAction(formData);
      } finally {
        submittingRef.current = false;
      }
    });
  }

  // some com o aviso assim que a pessoa corrige o campo
  function clearFixed() {
    setTimeout(() => {
      if (!formRef.current) return;
      const now = check(formRef.current);
      setErrors((current) => Object.fromEntries(Object.entries(current).filter(([id]) => id in now)));
    }, 0);
  }

  return (
    <form
      ref={formRef}
      // sem isso, um toque antes do React carregar manda os campos (CPF, telefone) na URL
      method="post"
      onSubmit={handleSubmit}
      onInput={clearFixed}
      onClick={clearFixed}
      noValidate
      className="flex animate-in flex-col gap-8 fade-in duration-200 motion-reduce:animate-none"
    >
      {/* honeypot: invisível para pessoas, robôs costumam preencher todo campo */}
      <div aria-hidden="true" className="absolute -left-[9999px]" tabIndex={-1}>
        <label>
          Deixe em branco
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <FormSection
        title="Aula experimental"
        icon={Volleyball}
        hint="Deixe seu nome e WhatsApp. A equipe do Titans entra em contato para combinar o dia da sua aula."
      >
        <Field label="Nome completo" htmlFor="trial_full_name" error={errors.trial_full_name}>
          <Input id="trial_full_name" name="full_name" autoComplete="name" aria-invalid={Boolean(errors.trial_full_name)} />
        </Field>
        <Field label="WhatsApp" htmlFor="trial_phone" error={errors.trial_phone}>
          <Input
            id="trial_phone"
            name="phone"
            inputMode="numeric"
            placeholder="(00) 00000-0000"
            autoComplete="tel-national"
            aria-invalid={Boolean(errors.trial_phone)}
            value={phone}
            onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
          />
        </Field>
      </FormSection>

      {categories.length > 0 && (
        <FormSection
          title="Turma de interesse"
          icon={UsersThree}
          hint="Selecione a turma que deseja experimentar. Se não souber, deixe em branco que a equipe ajuda."
        >
          <CategoryTiles categories={categories} defaultIds={defaultCategoryIds} />
        </FormSection>
      )}

      <div className="flex flex-col gap-1">
        <label className="flex cursor-pointer items-start gap-3 border-y border-border py-3.5">
          <Checkbox name="consent_contact" className="mt-0.5" />
          <span className="leading-snug">
            Autorizo a equipe do Titans Araras a entrar em contato comigo pelo WhatsApp e concordo com a{" "}
            <a href="/privacidade" target="_blank" rel="noreferrer" className="font-semibold text-gold underline">
              Política de privacidade
            </a>
            .
          </span>
        </label>
        {errors.consent_contact && (
          <p role="alert" className="text-sm font-semibold text-destructive">
            {errors.consent_contact}
          </p>
        )}
      </div>

      {state.error && (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-base font-semibold text-destructive">
          Não foi possível enviar sua solicitação. {state.error}
        </p>
      )}

      <div>
        <Button type="submit" size="lg" variant="gold" className="w-full" disabled={isPending}>
          {isPending ? (
            <>
              <CircleNotch className="size-5 animate-spin" /> Enviando...
            </>
          ) : (
            "Agendar aula experimental"
          )}
        </Button>
      </div>
    </form>
  );
}
