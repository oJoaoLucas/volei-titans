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
    text: "Preencha seus dados para realizar a inscrição. A comissão confirma o cadastro.",
  },
  {
    mode: "experimental" as const,
    icon: HandWaving,
    title: "Experimental",
    text: "Quer conhecer o Titans antes? Deixe nome e WhatsApp e a equipe chama você.",
  },
];

/**
 * Escolha do topo da página: inscrição ou aula experimental. Os dois formulários ficam montados
 * e só um aparece, assim quem trocar de opção sem querer não perde o que já digitou.
 */
export function SignupChooser({
  categories,
  trialCategories,
  trialDefaultIds,
  initialMode,
  signupAction,
  trialAction,
}: {
  categories: Category[];
  /** turmas do pedido de aula experimental (sem a Comissão Técnica) */
  trialCategories: Category[];
  /** turma que já vem marcada no pedido de aula experimental */
  trialDefaultIds?: string[];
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
        <div role="radiogroup" aria-label="Como você quer começar?" className="relative grid grid-cols-2 gap-1 rounded-full bg-secondary p-1.5">
          {/* indicador dourado: desliza entre as duas opções (só transform) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1.5 left-1.5 w-[calc(50%-0.375rem-2px)] rounded-full bg-gold shadow-sm transition-transform duration-[260ms] ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none"
            style={{ transform: mode === "experimental" ? "translateX(calc(100% + 4px))" : "translateX(0)" }}
          />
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
                  "relative flex min-h-10 min-w-0 items-center justify-center gap-1.5 rounded-full px-1.5 text-[0.85rem] font-bold transition-[color,transform] duration-150 active:scale-[0.97] min-[400px]:gap-2 min-[400px]:text-[0.95rem] sm:text-base",
                  selected ? "text-gold-foreground" : "text-muted-foreground hover:text-foreground"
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

      <div hidden={mode !== "inscricao"} className="step-enter">
        <AthleteForm mode="public" categories={categories} action={signupAction} submitLabel="Enviar inscrição" />
      </div>
      <div hidden={mode !== "experimental"} className="step-enter">
        <TrialForm categories={trialCategories} defaultCategoryIds={trialDefaultIds} action={trialAction} />
      </div>
    </div>
  );
}
