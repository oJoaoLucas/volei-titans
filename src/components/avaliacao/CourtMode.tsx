"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowCounterClockwise, CaretLeft, CaretRight, CloudArrowUp, CloudCheck, CloudSlash, Pause, Play, Timer } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { saveAssessmentAction } from "@/app/admin/(protected)/avaliacoes/actions";
import { useCanEdit } from "@/components/admin/EditLock";
import { Input } from "@/components/ui/input";
import {
  SCORE_LABEL, SERVE_TYPES, SKILLS, SKILL_EXECUTIONS, TACTICS, TACTIC_SCALE, TECHNIQUE, TESTS, best, fmt, skillAverage,
  type Attempt, type SkillKey, type TestDef,
} from "@/lib/avaliacao/protocolo";
import type { AssessmentPayload } from "@/lib/data/avaliacoes";
import { PhotoStep } from "@/components/avaliacao/PhotoStep";

const STEPS = [
  { key: "dados", label: "Dados" },
  { key: "fotos", label: "Fotos" },
  { key: "medidas", label: "Medidas" },
  { key: "saltos", label: "Saltos" },
  { key: "agilidade", label: "Agilidade" },
  { key: "fundamentos", label: "Fundamentos" },
  { key: "core", label: "Core" },
  { key: "tatica", label: "Tática" },
] as const;

const REASONS = ["Dor", "Sem atestado", "Ausente", "Outro"];
const HANDS: [string, string][] = [["destra", "Destra"], ["canhota", "Canhota"], ["ambidestra", "Ambidestra"]];
const FEET: [string, string][] = [["direito", "Direito"], ["esquerdo", "Esquerdo"], ["nao_sei", "Não sei"]];
const POSITIONS: [string, string][] = [["levantador", "Levantador"], ["ponteiro", "Ponteiro"], ["central", "Central"], ["oposto", "Oposto"], ["libero", "Líbero"]];

const chip = (on: boolean) =>
  cn("min-h-10 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card hover:border-muted-foreground/60");

type SyncState = "salvo" | "salvando" | "pendente";

function Stopwatch({ onUse }: { onUse: (seconds: number) => void }) {
  const [ms, setMs] = useState(0);
  const [running, setRunning] = useState(false);
  const start = useRef(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setMs(Date.now() - start.current), 31);
    return () => clearInterval(t);
  }, [running]);
  const s = (ms / 1000).toFixed(2).replace(".", ",");
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-header p-2.5 text-header-foreground">
      <Timer className="size-5 shrink-0" />
      <span className="font-mono text-xl font-bold tabular-nums">{s}</span>
      <div className="ml-auto flex gap-1.5">
        <button type="button" className="flex h-10 items-center gap-1 rounded-full bg-gold px-4 font-bold text-gold-foreground"
          onClick={() => {
            if (running) setRunning(false);
            else { start.current = Date.now() - ms; setRunning(true); }
          }}>
          {running ? <><Pause className="size-4" weight="fill" /> Parar</> : <><Play className="size-4" weight="fill" /> {ms ? "Seguir" : "Iniciar"}</>}
        </button>
        {!running && ms > 0 && (
          <>
            <button type="button" className="h-10 rounded-full bg-white/15 px-3 text-sm font-bold" onClick={() => { onUse(Math.round(ms / 10) / 100); setMs(0); }}>Usar</button>
            <button type="button" aria-label="Zerar" className="h-10 rounded-full bg-white/15 px-3" onClick={() => setMs(0)}><ArrowCounterClockwise className="size-4" /></button>
          </>
        )}
      </div>
    </div>
  );
}

function TestBlock({ def, attempts, onChange, blocked, lastValue }: {
  def: TestDef; attempts: Attempt[]; onChange: (a: Attempt[]) => void; blocked: boolean; lastValue: number | null;
}) {
  const notDone = attempts.find((a) => a.value === null && a.not_done_reason)?.not_done_reason ?? null;
  const top = best(def, attempts);
  const setAttempt = (n: number, value: number | null) => {
    const rest = attempts.filter((a) => a.attempt !== n && a.value !== null);
    onChange(value === null ? rest : [...rest, { attempt: n, value, not_done_reason: null }].sort((x, y) => x.attempt - y.attempt));
  };
  const firstEmpty = Array.from({ length: def.attempts }, (_, i) => i + 1).find((n) => !attempts.some((a) => a.attempt === n && a.value !== null));
  const disabled = (blocked && def.physical) || !!notDone;
  return (
    <section className="flex flex-col gap-2.5 rounded-2xl border border-border bg-card p-3.5">
      <div>
        <p className="font-bold">{def.name}{def.optional && <span className="font-normal text-muted-foreground"> (opcional)</span>}</p>
        <p className="text-xs text-muted-foreground">{def.how}</p>
        {lastValue != null && <p className="text-xs text-muted-foreground">Última avaliação: {fmt(def.key, lastValue)}</p>}
      </div>
      {blocked && def.physical ? (
        <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">Bloqueado: triagem com SIM e atestado pendente.</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: def.attempts }, (_, i) => i + 1).map((n) => {
              const v = attempts.find((a) => a.attempt === n)?.value ?? null;
              const isBest = v !== null && v === top && def.attempts > 1;
              return (
                <label key={n} className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground">{def.attempts > 1 ? `${n}ª` : "Valor"} ({def.unit})</span>
                  <Input type="number" inputMode="decimal" step="any" disabled={disabled}
                    className={cn("h-10 text-base font-bold tabular-nums", isBest && "border-gold ring-2 ring-gold/40")}
                    value={v ?? ""}
                    onChange={(e) => setAttempt(n, e.target.value === "" ? null : Number(e.target.value.replace(",", ".")))} />
                </label>
              );
            })}
          </div>
          {def.unit === "s" && !disabled && firstEmpty && (
            <Stopwatch onUse={(sec) => setAttempt(firstEmpty, sec)} />
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Não realizado:</span>
            {REASONS.map((r) => (
              <button key={r} type="button" className={cn(chip(notDone === r), "min-h-8 px-2.5 text-xs")}
                onClick={() => onChange(notDone === r ? [] : [{ attempt: 1, value: null, not_done_reason: r }])}>
                {r}
              </button>
            ))}
            {top != null && <span className="ml-auto text-sm font-bold">Melhor: {fmt(def.key, top)}</span>}
          </div>
        </>
      )}
    </section>
  );
}

function SkillPad({ skill, value, onChange, onDone }: {
  skill: (typeof SKILLS)[number]; value: AssessmentPayload["skills"][SkillKey]; onChange: (v: NonNullable<AssessmentPayload["skills"][SkillKey]>) => void; onDone: () => void;
}) {
  const v = value ?? { scores: [], serve_type: null, technique: null, notes: null };
  const full = v.scores.length >= SKILL_EXECUTIONS;
  const tap = (n: number) => {
    if (full) return;
    const scores = [...v.scores, n];
    onChange({ ...v, scores });
    if (scores.length === SKILL_EXECUTIONS) setTimeout(onDone, 350);
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">Nota 3 ({skill.perfect}). Toque uma nota por bola.</p>
      <div className="flex items-center justify-between">
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: SKILL_EXECUTIONS }, (_, i) => (
            <span key={i} className={cn("flex size-7 items-center justify-center rounded-full text-sm font-bold",
              v.scores[i] === undefined ? "bg-secondary text-muted-foreground" : v.scores[i] === 3 ? "bg-gold text-gold-foreground" : v.scores[i] === 0 ? "bg-destructive text-white" : "bg-primary text-primary-foreground")}>
              {v.scores[i] ?? i + 1}
            </span>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((n) => (
          <button key={n} type="button" disabled={full} onClick={() => tap(n)}
            className={cn("flex h-20 flex-col items-center justify-center rounded-2xl text-xl font-bold active:scale-95 disabled:opacity-40",
              n === 3 ? "bg-gold text-gold-foreground" : n === 0 ? "bg-destructive text-white" : "bg-primary text-primary-foreground")}>
            {n}
            <span className="text-xs font-semibold">{SCORE_LABEL[n]}</span>
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between text-sm">
        <button type="button" disabled={!v.scores.length} className="flex items-center gap-1 font-semibold text-muted-foreground disabled:opacity-40"
          onClick={() => onChange({ ...v, scores: v.scores.slice(0, -1) })}>
          <ArrowCounterClockwise className="size-4" /> Desfazer
        </button>
        <span className="font-bold">{v.scores.length}/{SKILL_EXECUTIONS} · média {skillAverage(v.scores)?.toFixed(2).replace(".", ",") ?? "-"}</span>
      </div>
      {skill.key === "saque" && (
        <div className="flex flex-wrap gap-1.5">
          {SERVE_TYPES.map(([k, l]) => <button key={k} type="button" className={chip(v.serve_type === k)} onClick={() => onChange({ ...v, serve_type: k })}>{l}</button>)}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {TECHNIQUE.map(([k, l]) => <button key={k} type="button" className={chip(v.technique === k)} onClick={() => onChange({ ...v, technique: k })}>{l}</button>)}
      </div>
      <Input placeholder="Observação (ex.: cotovelo baixo no saque)" value={v.notes ?? ""} onChange={(e) => onChange({ ...v, notes: e.target.value })} className="h-10" />
    </div>
  );
}

/**
 * Modo quadra: lançamento rápido no celular, na ordem do dia de avaliação. Cada mudança fica guardada no
 * celular na hora (localStorage) e sobe para o servidor em seguida; sem sinal, fica "pendente" e reenvia
 * sozinho quando a internet volta.
 */
export function CourtMode({ id, initial, updatedAt, blocked, lastIndicators, photos, photosAllowed }: {
  id: string; initial: AssessmentPayload; updatedAt: string; blocked: boolean; lastIndicators: Record<string, number | null> | null;
  photos: Record<string, string>; photosAllowed: boolean;
}) {
  const storageKey = `titans:avaliacao:${id}`;
  // o que ficou no celular sem enviar (ex.: fechou a página sem sinal) vence o que veio do servidor.
  // Este componente só roda no navegador (CourtModeClient carrega sem SSR), então dá para ler na hora.
  const [local] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const saved = raw ? (JSON.parse(raw) as { payload: AssessmentPayload; dirty: boolean; at: string }) : null;
      return saved && saved.dirty && saved.at > updatedAt ? saved.payload : null;
    } catch {
      return null;
    }
  });
  const [p, setP] = useState<AssessmentPayload>(local ?? initial);
  const [step, setStep] = useState(0);
  const [skill, setSkill] = useState<SkillKey>("saque");
  const [sync, setSync] = useState<SyncState>(local ? "pendente" : "salvo");
  const restored = !!local;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(p);
  // outro aparelho assumiu este atleta: para de gravar (senão sobrescreveria o que ele lançou)
  const canEdit = useCanEdit();
  const canEditRef = useRef(canEdit);
  useEffect(() => {
    canEditRef.current = canEdit;
    if (!canEdit && timer.current) clearTimeout(timer.current);
  }, [canEdit]);

  const push = useCallback(async () => {
    if (!canEditRef.current) return;
    setSync("salvando");
    try {
      const r = await saveAssessmentAction(id, latest.current);
      if (!r.ok) throw new Error(r.error);
      try { localStorage.setItem(storageKey, JSON.stringify({ payload: latest.current, dirty: false, at: new Date().toISOString() })); } catch {}
      setSync("salvo");
    } catch {
      setSync("pendente");
    }
  }, [id, storageKey]);

  useEffect(() => {
    const onOnline = () => push();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [push]);

  function update(next: AssessmentPayload) {
    setP(next);
    latest.current = next;
    try { localStorage.setItem(storageKey, JSON.stringify({ payload: next, dirty: true, at: new Date().toISOString() })); } catch {}
    setSync("pendente");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { if (navigator.onLine) push(); }, 1200);
  }

  const setHeader = (patch: Partial<AssessmentPayload["header"]>) => update({ ...latest.current, header: { ...latest.current.header, ...patch } });
  const group = STEPS[step].key;
  const goStep = (n: number) => { setStep(n); window.scrollTo({ top: 0, behavior: "smooth" }); };

  return (
    <div className="flex flex-col gap-3">
      <div className="sticky top-0 z-10 -mx-4 flex flex-col gap-2 bg-background/95 px-4 py-2 backdrop-blur">
        <div className="flex items-center justify-between text-xs font-semibold">
          {sync === "salvo" && <span className="flex items-center gap-1 text-success"><CloudCheck className="size-4" weight="fill" /> Salvo</span>}
          {sync === "salvando" && <span className="flex items-center gap-1 text-muted-foreground"><CloudArrowUp className="size-4" /> Salvando...</span>}
          {sync === "pendente" && (
            <button type="button" onClick={push} className="flex items-center gap-1 text-gold-text">
              <CloudSlash className="size-4" weight="fill" /> Pendente de envio (guardado no celular) · tentar agora
            </button>
          )}
          <span className="text-muted-foreground">{step + 1}/{STEPS.length}</span>
        </div>
        <nav className="flex gap-1 overflow-x-auto" aria-label="Etapas da avaliação">
          {STEPS.map((s, i) => (
            <button key={s.key} type="button" onClick={() => goStep(i)} aria-current={i === step ? "step" : undefined}
              className={cn("flex-none rounded-full px-3 py-1.5 text-xs font-bold", i === step ? "bg-primary text-primary-foreground" : "bg-secondary")}>
              {s.label}
            </button>
          ))}
        </nav>
      </div>

      {restored && <p className="rounded-xl bg-gold/20 px-3 py-2 text-sm font-semibold text-gold-text">Recuperei o que estava guardado no celular e ainda não tinha subido.</p>}

      {group === "dados" && (
        <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5">
          <label className="flex flex-col gap-1 text-sm font-semibold">Data
            <Input type="date" className="h-10 w-full min-w-0 appearance-none" value={p.header.assessed_on} onChange={(e) => setHeader({ assessed_on: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">Avaliador
            <Input className="h-10" value={p.header.evaluator ?? ""} onChange={(e) => setHeader({ evaluator: e.target.value })} />
          </label>
          <div className="flex flex-col gap-1.5 text-sm font-semibold">Posição principal
            <div className="flex flex-wrap gap-1.5">
              {POSITIONS.map(([k, l]) => <button key={k} type="button" className={chip(p.header.position === k)} onClick={() => setHeader({ position: k })}>{l}</button>)}
            </div>
          </div>
          <div className="flex flex-col gap-1.5 text-sm font-semibold">Mão dominante <span className="text-xs font-normal text-muted-foreground">(veio da anamnese, confira)</span>
            <div className="flex flex-wrap gap-1.5">
              {HANDS.map(([k, l]) => <button key={k} type="button" className={chip(p.header.dominant_hand === k)} onClick={() => setHeader({ dominant_hand: k })}>{l}</button>)}
            </div>
          </div>
          <div className="flex flex-col gap-1.5 text-sm font-semibold">Pé de impulsão no ataque
            <div className="flex flex-wrap gap-1.5">
              {FEET.map(([k, l]) => <button key={k} type="button" className={chip(p.header.takeoff_foot === k)} onClick={() => setHeader({ takeoff_foot: k })}>{l}</button>)}
            </div>
          </div>
          <label className="flex flex-col gap-1 text-sm font-semibold">Treinos por semana
            <Input type="number" inputMode="numeric" className="h-10 w-24" value={p.header.trainings_per_week ?? ""}
              onChange={(e) => setHeader({ trainings_per_week: e.target.value === "" ? null : Number(e.target.value) })} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">Dor ou lesão hoje? (pergunte antes de começar)
            <Input className="h-10" placeholder="Não / onde" value={p.header.pain_today ?? ""} onChange={(e) => setHeader({ pain_today: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">Condições do teste
            <Input className="h-10" placeholder="quadra, piso, calçado, horário" value={p.header.conditions ?? ""} onChange={(e) => setHeader({ conditions: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">Pasta dos vídeos no Drive (link, só a comissão vê)
            <Input className="h-10" inputMode="url" placeholder="https://drive.google.com/..." value={p.header.video_link ?? ""} onChange={(e) => setHeader({ video_link: e.target.value })} />
          </label>
        </section>
      )}

      {group === "fotos" && <PhotoStep assessmentId={id} photos={photos} allowed={photosAllowed} />}

      {(group === "medidas" || group === "saltos" || group === "agilidade" || group === "core") &&
        TESTS.filter((t) => t.group === group).map((def) => (
          <TestBlock key={def.key} def={def} blocked={blocked} lastValue={lastIndicators?.[def.key] ?? null}
            attempts={p.results[def.key] ?? []} onChange={(a) => update({ ...latest.current, results: { ...latest.current.results, [def.key]: a } })} />
        ))}

      {group === "fundamentos" && (
        <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5">
          <div className="flex gap-1 overflow-x-auto">
            {SKILLS.map((s) => {
              const n = p.skills[s.key]?.scores.length ?? 0;
              return (
                <button key={s.key} type="button" onClick={() => setSkill(s.key)}
                  className={cn("flex-none rounded-full px-3 py-1.5 text-xs font-bold", skill === s.key ? "bg-primary text-primary-foreground" : n >= SKILL_EXECUTIONS ? "bg-success/20" : "bg-secondary")}>
                  {s.name} {n ? `${n}/10` : ""}
                </button>
              );
            })}
          </div>
          <h2 className="text-xl">{SKILLS.find((s) => s.key === skill)!.name}</h2>
          {skill === "bloqueio" && <p className="-mt-2 text-xs text-muted-foreground">Opcional para iniciantes: se o atleta ainda não bloqueia, pode pular.</p>}
          <SkillPad key={skill} skill={SKILLS.find((s) => s.key === skill)!} value={p.skills[skill]}
            onChange={(v) => update({ ...latest.current, skills: { ...latest.current.skills, [skill]: v } })}
            onDone={() => {
              const i = SKILLS.findIndex((s) => s.key === skill);
              if (i < SKILLS.length - 1) setSkill(SKILLS[i + 1].key);
            }} />
        </section>
      )}

      {group === "fundamentos" && TESTS.filter((t) => t.group === "fundamentos").map((def) => (
        <TestBlock key={def.key} def={def} blocked={blocked} lastValue={lastIndicators?.[def.key] ?? null}
          attempts={p.results[def.key] ?? []} onChange={(a) => update({ ...latest.current, results: { ...latest.current.results, [def.key]: a } })} />
      ))}

      {group === "tatica" && (
        <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-3.5">
          <p className="text-sm text-muted-foreground">Jogo-treino de 15 a 20 min. Nota de 1 (raramente) a 5 (sempre). Mesmo avaliador em todas as avaliações.</p>
          {TACTICS.map(([k, name, desc]) => (
            <div key={k} className="flex flex-col gap-1.5">
              <p className="text-sm font-bold">{name} <span className="font-normal text-muted-foreground">· {desc}</span></p>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" aria-label={`${n}: ${TACTIC_SCALE[n]}`} className={cn(chip(p.tactics[k] === n), "flex-1 px-0")}
                    onClick={() => update({ ...latest.current, tactics: { ...latest.current.tactics, [k]: n } })}>{n}</button>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      <div className="flex gap-2">
        {step > 0 && (
          <button key="voltar" type="button" onClick={() => goStep(step - 1)} className="flex h-10 items-center gap-1 rounded-full border border-input px-4 font-bold">
            <CaretLeft className="size-5" /> Voltar
          </button>
        )}
        {step < STEPS.length - 1 && (
          <button key="avancar" type="button" onClick={() => goStep(step + 1)} className="flex h-10 flex-1 items-center justify-center gap-1 rounded-full bg-primary font-bold text-primary-foreground">
            {STEPS[step + 1].label} <CaretRight className="size-5" />
          </button>
        )}
      </div>
    </div>
  );
}
