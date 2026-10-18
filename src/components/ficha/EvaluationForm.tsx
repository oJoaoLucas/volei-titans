"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "cn";
import { FloppyDisk } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Delta } from "@/components/ficha/Delta";
import { FUNDAMENTOS, POSITIONS, POSITION_LABELS, SCORE_BANDS, scoreBand, type Position } from "@/lib/ficha/fundamentos";
import { delta, formatScore, summarize, type Scores } from "@/lib/ficha/calculo";
import { saveEvaluationAction } from "@/app/admin/(protected)/atletas/[id]/ficha/actions";

type FormState = {
  evaluated_on: string;
  evaluator_athlete_id: string | null;
  position: Position | null;
  notes: string;
  scores: Scores;
};

const NOTES = Array.from({ length: 11 }, (_, i) => i);

/** Lê e grava o rascunho do celular; o navegador pode bloquear o armazenamento, e aí só não guarda. */
function readDraftRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
const noSubscribe = () => () => {};
function writeDraft(key: string, state: FormState | null) {
  try {
    if (state) window.localStorage.setItem(key, JSON.stringify(state));
    else window.localStorage.removeItem(key);
  } catch {
    // sem armazenamento (aba anônima, por exemplo): o formulário continua funcionando
  }
}

export function EvaluationForm({
  athleteId,
  evaluationId,
  coaches,
  initial,
  reference,
  today,
}: {
  athleteId: string;
  /** null = avaliação nova */
  evaluationId: string | null;
  coaches: { id: string; full_name: string }[];
  initial: FormState;
  /** avaliação anterior, para mostrar "na última" e a variação ao vivo */
  reference: { date: string; scores: Scores } | null;
  today: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState<FormState>(initial);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initial));
  const draftKey = `titans-ficha-rascunho:${athleteId}:${evaluationId ?? "nova"}`;
  const dirty = JSON.stringify(form) !== savedSnapshot;

  // rascunho: se a internet caiu ou a tela fechou no meio, as notas ficam guardadas neste aparelho
  // e a tela oferece recuperar (no servidor não existe rascunho, por isso o snapshot nulo lá)
  const draftRaw = useSyncExternalStore(noSubscribe, () => readDraftRaw(draftKey), () => null);
  const [draftHandled, setDraftHandled] = useState(false);
  const offerDraft = !draftHandled && !dirty && draftRaw !== null && draftRaw !== savedSnapshot;

  // depois que a pessoa mexe, o rascunho acompanha o formulário (e some se ela voltar ao que estava salvo)
  useEffect(() => {
    if (dirty) writeDraft(draftKey, form);
    else if (draftHandled) writeDraft(draftKey, null);
  }, [draftKey, dirty, draftHandled, form]);

  /** Toda edição passa por aqui: mexeu, o rascunho antigo deixa de ser oferecido. */
  function edit(updater: (prev: FormState) => FormState) {
    setDraftHandled(true);
    setForm(updater);
  }

  function recoverDraft() {
    try {
      setForm(JSON.parse(draftRaw!) as FormState);
    } catch {
      writeDraft(draftKey, null);
    }
    setDraftHandled(true);
  }

  function discardDraft() {
    writeDraft(draftKey, null);
    setDraftHandled(true);
  }

  // avisa antes de sair com notas sem salvar (mesma regra da chamada)
  useEffect(() => {
    if (!dirty) return;
    const message = "Você tem notas sem salvar. Sair mesmo assim? (Elas ficam guardadas como rascunho neste aparelho.)";
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = message;
    };
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || e.defaultPrevented) return;
      if (link.origin === window.location.origin && link.pathname !== window.location.pathname && !window.confirm(message)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const summary = useMemo(() => summarize(form.scores), [form.scores]);
  const refSummary = useMemo(() => (reference ? summarize(reference.scores) : null), [reference]);
  const scoredCount = Object.keys(form.scores).length;

  function setScore(key: string, value: number) {
    edit((prev) => {
      const scores = { ...prev.scores };
      // tocar de novo na nota marcada deixa o critério sem nota (não é zero)
      if (scores[key] === value) delete scores[key];
      else scores[key] = value;
      return { ...prev, scores };
    });
  }

  function clearFundamento(fundamentoKey: string) {
    edit((prev) => ({
      ...prev,
      scores: Object.fromEntries(Object.entries(prev.scores).filter(([k]) => !k.startsWith(`${fundamentoKey}.`))),
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (scoredCount === 0) {
      toast.error("Dê nota pelo menos em um critério.");
      return;
    }
    startTransition(async () => {
      const result = await saveEvaluationAction(athleteId, evaluationId, {
        evaluated_on: form.evaluated_on,
        evaluator_athlete_id: form.evaluator_athlete_id,
        position: form.position,
        notes: form.notes,
        scores: Object.entries(form.scores).map(([criterion_key, score]) => ({ criterion_key, score })),
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      writeDraft(draftKey, null);
      setDraftHandled(true);
      setSavedSnapshot(JSON.stringify(form));
      toast.success(evaluationId ? "Avaliação atualizada!" : "Avaliação salva!");
      router.push(`/admin/atletas/${athleteId}/ficha`);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {offerDraft && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl bg-gold/20 px-4 py-3">
          <p className="min-w-0 flex-1 basis-60 font-semibold">Tem notas desta avaliação que não foram salvas da outra vez.</p>
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={recoverDraft}>
              Recuperar
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={discardDraft}>
              Descartar
            </Button>
          </div>
        </div>
      )}
      <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-3 md:p-5">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="ficha-data">Data</Label>
          <Input
            id="ficha-data"
            type="date"
            required
            max={today}
            value={form.evaluated_on}
            onChange={(e) => edit((p) => ({ ...p, evaluated_on: e.target.value }))}
            className="appearance-none"
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="ficha-avaliador">Quem avaliou</Label>
          <Select
            value={form.evaluator_athlete_id ?? "none"}
            onValueChange={(v) => edit((p) => ({ ...p, evaluator_athlete_id: v === "none" ? null : v }))}
          >
            <SelectTrigger id="ficha-avaliador" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Não informar</SelectItem>
              {coaches.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="ficha-posicao">Posição</Label>
          <Select
            value={form.position ?? "none"}
            onValueChange={(v) => edit((p) => ({ ...p, position: v === "none" ? null : (v as Position) }))}
          >
            <SelectTrigger id="ficha-posicao" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sem posição</SelectItem>
              {POSITIONS.map((p) => (
                <SelectItem key={p} value={p}>
                  {POSITION_LABELS[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="max-w-prose text-muted-foreground">
        {reference && !evaluationId ? (
          <p>
            Já vem com as notas da última avaliação ({reference.date}). Mexa só no que mudou.
          </p>
        ) : null}
        <p>Toque de novo numa nota marcada para deixar o critério sem nota.</p>
        <p className="mt-1 text-sm">
          {SCORE_BANDS.map((b) => `${b.min} a ${b.max} ${b.label}`).join(" · ")}
        </p>
      </div>

      {FUNDAMENTOS.map((f) => {
        const criteria = f.criteria.filter((c) => !c.retired || form.scores[c.key] !== undefined);
        const value = summary.fundamentos[f.key];
        return (
          <fieldset key={f.key} className="min-w-0 rounded-2xl border border-border bg-card p-4 md:p-5">
            <legend className="sr-only">{f.label}</legend>
            <div className="mb-2 flex items-center gap-3">
              <h2 className="min-w-0 flex-1 text-3xl text-balance" aria-hidden>
                {f.label}
              </h2>
              {value !== null && (
                <Button type="button" variant="ghost" size="sm" className="shrink-0 px-2" onClick={() => clearFundamento(f.key)}>
                  Não avaliar
                </Button>
              )}
              <span className={cn("shrink-0 font-heading text-3xl leading-none tabular-nums", value === null && "text-muted-foreground")}>
                {value === null ? "-" : formatScore(value)}
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {criteria.map((c) => {
                const current = form.scores[c.key];
                const before = reference?.scores[c.key];
                return (
                  <div key={c.key}>
                    <p className="flex flex-wrap items-baseline gap-x-2" id={`crit-${c.key}`}>
                      <span className="font-semibold">{c.label}</span>
                      {current !== undefined && <span className="text-sm text-muted-foreground">{scoreBand(current)}</span>}
                      {before !== undefined && before !== current && (
                        <span className="text-sm text-muted-foreground">na última: {before}</span>
                      )}
                    </p>
                    <div role="group" aria-labelledby={`crit-${c.key}`} className="mt-2 grid grid-cols-6 gap-1.5 sm:grid-cols-11">
                      {NOTES.map((n) => {
                        const selected = current === n;
                        return (
                          <button
                            key={n}
                            type="button"
                            aria-pressed={selected}
                            aria-label={`Nota ${n}`}
                            onClick={() => setScore(c.key, n)}
                            className={cn(
                              "h-11 rounded-xl text-lg font-bold tabular-nums outline-none",
                              "transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.96] motion-reduce:active:scale-100",
                              "focus-visible:ring-3 focus-visible:ring-ring/50",
                              selected
                                ? "bg-primary text-primary-foreground"
                                : "bg-secondary text-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_6%)]",
                              !selected && before === n && "ring-2 ring-inset ring-muted-foreground/35"
                            )}
                          >
                            {n}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </fieldset>
        );
      })}

      <div className="flex flex-col gap-1.5 rounded-2xl border border-border bg-card p-4 md:p-5">
        <Label htmlFor="ficha-obs">Observações (opcional)</Label>
        <Textarea
          id="ficha-obs"
          maxLength={1000}
          rows={4}
          value={form.notes}
          onChange={(e) => edit((p) => ({ ...p, notes: e.target.value }))}
          placeholder="O que treinar, o que melhorou, combinado com a atleta..."
        />
        <p className="text-sm text-muted-foreground">Lesão e saúde não entram aqui: ficam no cadastro, no quadro Saúde.</p>
      </div>

      {/* rodapé que acompanha a rolagem: a nota geral ao vivo e o salvar sempre à mão */}
      <div className="sticky bottom-3 z-10 flex items-center gap-3 rounded-2xl border border-border bg-card/95 p-3 shadow-[0_8px_24px_-8px_rgb(10_13_25/0.25)] backdrop-blur-sm">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold whitespace-nowrap text-muted-foreground">Nota geral</p>
          <p className="flex items-baseline gap-2">
            <span className="font-heading text-4xl leading-none tabular-nums">{formatScore(summary.overall)}</span>
            {refSummary && <Delta value={delta(summary.overall, refSummary.overall)} />}
          </p>
        </div>
        <Button type="submit" disabled={isPending || scoredCount === 0}>
          <FloppyDisk className="size-5" /> {isPending ? "Salvando..." : evaluationId ? "Salvar alterações" : "Salvar avaliação"}
        </Button>
      </div>
    </form>
  );
}
