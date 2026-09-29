"use client";

import { useState } from "react";
import { HandWaving, UserPlus } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { AthleteForm, type AthleteActionState } from "@/components/inscricao/AthleteForm";
import { TrialForm } from "@/components/inscricao/TrialForm";
import type { Category } from "@/lib/types";

type Mode = "inscricao" | "experimental";
type FormAction = (prev: AthleteActionState, formData: FormData) => Promise<AthleteActionState>;

const OPTIONS = [
  {
    mode: "inscricao" as const,
    icon: UserPlus,
    title: "Inscrição",
    text: "Preencha a ficha e a comissão confirma o seu cadastro.",
  },
  {
    mode: "experimental" as const,
    icon: HandWaving,
    title: "Experimental",
    text: "Quer fazer uma aula experimental antes? Deixe nome e WhatsApp e a equipe chama você.",
  },
];

/**
 * Escolha do topo da página: inscrição ou aula experimental. Os dois formulários ficam montados
 * e só um aparece, assim quem trocar de opção sem querer não perde o que já digitou.
 */
export function SignupChooser({
  categories,
  initialMode,
  signupAction,
  trialAction,
}: {
  categories: Category[];
  initialMode: Mode;
  signupAction: FormAction;
  trialAction: FormAction;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);

  function choose(next: Mode) {
    setMode(next);
    // deixa o link compartilhável: /inscricao?tipo=experimental
    window.history.replaceState(null, "", next === "experimental" ? "?tipo=experimental" : window.location.pathname);
  }

  const current = OPTIONS.find((o) => o.mode === mode)!;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div role="radiogroup" aria-label="Como você quer começar?" className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1.5">
          {OPTIONS.map((option) => {
            const Icon = option.icon;
            const selected = mode === option.mode;
            return (
              <button
                key={option.mode}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => choose(option.mode)}
                className={cn(
                  "flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-full px-2 text-[0.95rem] font-bold transition-colors sm:text-base",
                  selected ? "bg-gold text-gold-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-5 shrink-0" weight={selected ? "fill" : "regular"} />
                <span className="truncate">{option.title}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 px-2 text-sm text-muted-foreground">{current.text}</p>
      </div>

      <div hidden={mode !== "inscricao"}>
        <AthleteForm mode="public" categories={categories} action={signupAction} submitLabel="Enviar inscrição" />
      </div>
      <div hidden={mode !== "experimental"}>
        <TrialForm categories={categories} action={trialAction} />
      </div>
    </div>
  );
}
