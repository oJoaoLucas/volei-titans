"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CaretRight, CheckCircle } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { Reveal } from "@/components/site/Reveal";
import { CTA, trialHref, WHATSAPP_MESSAGES, whatsappHref } from "@/lib/site/content";
import { daysInWords, daysWithArticles, WEEKDAYS_SHORT, type SiteTurma } from "@/lib/site/turmas";

type Filter = "todas" | "feminino" | "masculino";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "todas", label: "Todas" },
  { key: "feminino", label: "Feminino" },
  { key: "masculino", label: "Masculino" },
];
const ctaClass =
  "inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#001854] px-4 text-[0.8rem] font-bold text-white transition-[transform,background-color] duration-200 hover:bg-[#00236f] active:scale-[0.97] sm:px-6 sm:text-sm";
// segunda a sábado: as colunas do quadro
const DAYS = [1, 2, 3, 4, 5, 6];

/**
 * Quadro da semana: cada turma é uma linha e os dias de treino acendem em dourado.
 * Tocar numa turma escolhe ela e o botão leva para a aula experimental com a turma já marcada.
 */
export function WeekBoard({ turmas }: { turmas: SiteTurma[] }) {
  const [filter, setFilter] = useState<Filter>("todas");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // a linha só ganha a entrada em fade depois que a pessoa mexe no filtro (no carregamento fica parada)
  const [touched, setTouched] = useState(false);

  const visible = turmas.filter((t) => filter === "todas" || t.naipe === filter);
  const selected = turmas.find((t) => t.id === selectedId) ?? null;

  function pickFilter(next: Filter) {
    setTouched(true);
    setFilter(next);
    if (selected && next !== "todas" && selected.naipe !== next) setSelectedId(null);
  }

  if (turmas.length === 0) {
    return (
      <p className="rounded-2xl border border-[#d5d9e3] bg-white p-6 text-[#4a5268]">
        Os horários das turmas estão sendo atualizados. Fala com a gente no WhatsApp que a equipe passa os dias e horários de treino.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div role="group" aria-label="Mostrar turmas" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              aria-pressed={active}
              onClick={() => pickFilter(f.key)}
              className={cn(
                "h-11 rounded-full border px-5 text-sm font-bold transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.97]",
                active
                  ? "border-[#001854] bg-[#001854] text-white"
                  : "border-[#c9cfdc] bg-white text-[#0a0d19] hover:border-[#001854]"
              )}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <Reveal from="none" className="overflow-hidden rounded-2xl border border-[#d5d9e3] bg-white">
        {/* cabeçalho dos dias (só no computador; no celular os dias aparecem dentro de cada turma) */}
        <div className="hidden grid-cols-[minmax(11rem,1.4fr)_repeat(6,minmax(0,1fr))] border-b border-[#e3e7ef] bg-[#f5f6fa] md:grid" aria-hidden="true">
          <span className="px-5 py-3 text-xs font-bold text-[#4a5268]">Turma</span>
          {DAYS.map((d) => (
            <span key={d} className="py-3 text-center text-xs font-bold text-[#4a5268]">
              {WEEKDAYS_SHORT[d]}
            </span>
          ))}
        </div>

        <ul className="divide-y divide-[#e3e7ef]">
          {visible.map((t) => {
            const isSelected = t.id === selectedId;
            return (
              <li key={t.id} className={touched ? "site-row" : undefined}>
                <button
                  type="button"
                  onClick={() => setSelectedId(isSelected ? null : t.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    "grid w-full grid-cols-1 items-center gap-3 px-5 py-4 text-left transition-colors duration-200 md:grid-cols-[minmax(11rem,1.4fr)_repeat(6,minmax(0,1fr))] md:gap-0 md:py-3",
                    isSelected ? "bg-[#001854] text-white" : "hover:bg-[#f5f6fa]"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="font-heading text-[1.7rem] leading-none tracking-wide">{t.label}</span>
                    {/* os dias aparecem como pílulas ou barras (escondidas do leitor de tela); aqui vão por extenso */}
                    <span className="sr-only">, {daysInWords(t.days)}</span>
                    {isSelected && <CheckCircle weight="fill" className="size-5 text-gold" aria-hidden="true" />}
                    {/* celular: a seta avisa que a linha é de tocar (no computador o cursor e o realce já avisam) */}
                    {!isSelected && <CaretRight weight="bold" className="ml-auto size-5 text-[#8a93a8] md:hidden" aria-hidden="true" />}
                  </span>

                  {/* celular: os dias em pílulas */}
                  <span className="flex flex-wrap gap-1.5 md:hidden" aria-hidden="true">
                    {t.days.map((d) => (
                      <span key={d} className="rounded-full bg-gold px-3 py-1 text-xs font-bold text-[#0a0d19]">
                        {WEEKDAYS_SHORT[d]}
                      </span>
                    ))}
                  </span>

                  {/* computador: uma célula por dia; o treino vira uma barra dourada */}
                  {DAYS.map((d, i) => (
                    <span key={d} className="hidden h-10 items-center px-1.5 md:flex" aria-hidden="true">
                      {t.days.includes(d) ? (
                        <span className="site-bar block h-3 w-full rounded-full bg-gold" style={{ "--i": i } as React.CSSProperties} />
                      ) : (
                        <span className={cn("block h-px w-full", isSelected ? "bg-white/15" : "bg-[#e3e7ef]")} />
                      )}
                    </span>
                  ))}
                </button>
                {/* celular: o botão de agendar aparece colado na turma escolhida, sem precisar rolar até o fim do quadro */}
                {isSelected &&
                  (t.teens ? (
                    <a
                      href={whatsappHref(WHATSAPP_MESSAGES.teens)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-12 items-center justify-center gap-2 bg-gold px-5 text-sm font-bold text-[#0a0d19] transition-transform duration-200 active:scale-[0.98] md:hidden"
                    >
                      {CTA.waitlist.label}
                      <ArrowRight weight="bold" className="size-4" />
                    </a>
                  ) : (
                    <Link
                      href={trialHref(t.id)}
                      className="flex h-12 items-center justify-center gap-2 bg-gold px-5 text-sm font-bold text-[#0a0d19] transition-transform duration-200 active:scale-[0.98] md:hidden"
                    >
                      Agendar aula nesta turma
                      <ArrowRight weight="bold" className="size-4" />
                    </Link>
                  ))}
              </li>
            );
          })}
        </ul>
      </Reveal>

      <div
        aria-live="polite"
        data-whats-float-avoid
        className="flex flex-col gap-4 rounded-2xl bg-[#e9edf6] p-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between md:p-6"
      >
        {selected ? (
          <p className="text-[#0a0d19] sm:min-w-[16rem] sm:flex-1">
            <span className="font-bold">{selected.label}</span> treina {daysWithArticles(selected.days)}
            {selected.time ? `, às ${selected.time}` : ""}.{selected.teens ? " A turma tem lista de espera." : ""}
          </p>
        ) : (
          <p className="text-[#4a5268] sm:min-w-[16rem] sm:flex-1">
            Toque numa turma pra marcar a aula experimental nela.
          </p>
        )}
        {selected?.teens ? (
          <a href={whatsappHref(WHATSAPP_MESSAGES.teens)} target="_blank" rel="noopener noreferrer" className={ctaClass}>
            {CTA.waitlist.label}
            <ArrowRight weight="bold" className="size-4" />
          </a>
        ) : (
          <Link href={trialHref(selected?.id)} className={ctaClass}>
            {CTA.trial.label}
            <ArrowRight weight="bold" className="size-4" />
          </Link>
        )}
      </div>
    </div>
  );
}
