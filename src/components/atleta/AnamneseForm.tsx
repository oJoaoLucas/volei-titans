"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CaretLeft, CaretRight, CheckCircle, Plus, Trash } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { saveAnamneseDraftAction, submitAnamneseAction } from "@/app/atleta/anamnese-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  INJURY_TYPES, INTENSITIES, PAIN_REGIONS, PAIN_SIDES, PAIN_WHEN, TREATMENTS, checkSection, sectionsFor,
  type Activity, type Answers, type Field, type Injury, type Pain, type Pains, type Surgery,
} from "@/lib/anamnese/form";

type Kind = "completa" | "resumida";

const chip = (on: boolean) =>
  cn(
    "min-h-10 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors",
    on ? "border-gold bg-gold text-gold-foreground" : "border-input hover:border-muted-foreground/60"
  );

function Chips({ options, value, onChange, multi = false, className }: { options: [string, string][]; value: string | string[] | undefined; onChange: (v: string | string[]) => void; multi?: boolean; className?: string }) {
  const list = Array.isArray(value) ? value : value ? [value] : [];
  return (
    <div className={cn("flex flex-wrap gap-2", className)} role={multi ? "group" : "radiogroup"}>
      {options.map(([k, label]) => {
        const on = list.includes(k);
        return (
          <button key={k} type="button" role={multi ? "checkbox" : "radio"} aria-checked={on} className={chip(on)}
            onClick={() => onChange(multi ? (on ? list.filter((x) => x !== k) : [...list, k]) : k)}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

function painColor(n: number) {
  return n <= 3 ? "bg-sky-500" : n <= 6 ? "bg-amber-400" : "bg-red-500";
}

function PainsField({ value, onChange }: { value: Pains | undefined; onChange: (v: Pains) => void }) {
  const v: Pains = value ?? { nenhuma: false, itens: [] };
  const toggle = (regiao: string) => {
    const has = v.itens.find((i) => i.regiao === regiao);
    onChange({ ...v, nenhuma: false, itens: has ? v.itens.filter((i) => i.regiao !== regiao) : [...v.itens, { regiao, lado: "", nota: 3, quando: "" }] });
  };
  const update = (regiao: string, patch: Partial<Pain>) => onChange({ ...v, itens: v.itens.map((i) => (i.regiao === regiao ? { ...i, ...patch } : i)) });
  return (
    <div className="flex flex-col gap-3">
      <button type="button" className={cn(chip(v.nenhuma), "self-start")} aria-pressed={v.nenhuma}
        onClick={() => onChange({ nenhuma: !v.nenhuma, itens: [], detalhe: v.detalhe })}>
        {v.nenhuma && <CheckCircle className="mr-1 inline size-4" weight="fill" />} Não sinto dor
      </button>
      {!v.nenhuma && (
        <>
          <p className="text-sm text-muted-foreground">Onde dói?</p>
          <Chips multi options={PAIN_REGIONS} value={v.itens.map((i) => i.regiao)} onChange={(next) => {
            const nextList = next as string[];
            const changed = PAIN_REGIONS.map(([k]) => k).find((k) => nextList.includes(k) !== v.itens.some((i) => i.regiao === k));
            if (changed) toggle(changed);
          }} />
          {v.itens.map((p) => (
            <div key={p.regiao} className="flex flex-col gap-2.5 rounded-2xl border border-border bg-secondary/40 p-3">
              <p className="font-bold">{PAIN_REGIONS.find(([k]) => k === p.regiao)?.[1]}</p>
              <Chips options={PAIN_SIDES} value={p.lado} onChange={(x) => update(p.regiao, { lado: x as string })} />
              <div>
                <div className="flex items-center justify-between text-sm">
                  <span>Quanto dói</span>
                  <span className={cn("rounded-full px-2.5 py-0.5 font-bold text-black", painColor(p.nota))}>{p.nota}</span>
                </div>
                <input type="range" min={0} max={10} step={1} value={p.nota} aria-label={`Intensidade da dor em ${p.regiao}`}
                  onChange={(e) => update(p.regiao, { nota: Number(e.target.value) })} className="mt-1 w-full accent-[var(--gold)]" />
              </div>
              <Chips options={PAIN_WHEN} value={p.quando} onChange={(x) => update(p.regiao, { quando: x as string })} />
            </div>
          ))}
          <Textarea placeholder="Conte como é a dor e que movimento provoca (opcional)" value={v.detalhe ?? ""}
            onChange={(e) => onChange({ ...v, detalhe: e.target.value })} />
        </>
      )}
    </div>
  );
}

function InjuriesField({ value, onChange }: { value: Record<string, Injury> | undefined; onChange: (v: Record<string, Injury>) => void }) {
  const v = value ?? {};
  const set = (k: string, patch: Partial<Injury>) => onChange({ ...v, [k]: { ...(v[k] ?? { teve: false }), ...patch } });
  return (
    <div className="flex flex-col divide-y divide-border">
      {INJURY_TYPES.map(([k, label]) => {
        const i = v[k];
        return (
          <div key={k} className="flex flex-col gap-2 py-2.5 first:pt-0">
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 flex-1 text-sm font-semibold [overflow-wrap:anywhere]">{label}</span>
              <Chips className="shrink-0 flex-nowrap" options={[["nao", "Não"], ["sim", "Já tive"]]} value={i ? (i.teve ? "sim" : "nao") : undefined} onChange={(x) => set(k, { teve: x === "sim" })} />
            </div>
            {i?.teve && (
              <div className="flex flex-col gap-2 pl-1">
                {k === "outra" && <Input placeholder="Qual lesão?" value={i.nome ?? ""} onChange={(e) => set(k, { nome: e.target.value })} className="h-10" />}
                <Input placeholder="Ano" inputMode="numeric" maxLength={4} value={i.ano ?? ""} onChange={(e) => set(k, { ano: e.target.value.replace(/\D/g, "") })} className="h-10 w-28" />
                <Chips multi options={TREATMENTS} value={i.tratamento ?? []} onChange={(x) => set(k, { tratamento: x as string[] })} />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm">Ainda sente?</span>
                  <Chips className="shrink-0 flex-nowrap" options={[["nao", "Não"], ["sim", "Sim"]]} value={i.ainda === undefined ? undefined : i.ainda ? "sim" : "nao"} onChange={(x) => set(k, { ainda: x === "sim" })} />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ListField<T extends Record<string, string>>({ value, onChange, empty, max, render, blank, addLabel }: {
  value: T[] | undefined; onChange: (v: T[]) => void; empty: string; max: number; blank: T; addLabel: string;
  render: (item: T, set: (patch: Partial<T>) => void) => React.ReactNode;
}) {
  const list = value ?? [];
  return (
    <div className="flex flex-col gap-2.5">
      {list.length === 0 && <p className="text-sm text-muted-foreground">{empty}</p>}
      {list.map((item, idx) => (
        <div key={idx} className="relative flex flex-col gap-2 rounded-2xl border border-border bg-secondary/40 p-3 pr-11">
          {render(item, (patch) => onChange(list.map((x, j) => (j === idx ? { ...x, ...patch } : x))))}
          <button type="button" aria-label="Remover" className="absolute top-2 right-2 rounded-full p-2 text-muted-foreground hover:text-foreground"
            onClick={() => onChange(list.filter((_, j) => j !== idx))}>
            <Trash className="size-5" />
          </button>
        </div>
      ))}
      {list.length < max && (
        <button type="button" className={cn(chip(false), "self-start")} onClick={() => onChange([...list, { ...blank }])}>
          <Plus className="mr-1 inline size-4" weight="bold" /> {addLabel}
        </button>
      )}
    </div>
  );
}

function FieldInput({ f, value, onChange }: { f: Field; value: unknown; onChange: (v: unknown) => void }) {
  switch (f.type) {
    case "single":
    case "multi":
      return <Chips multi={f.type === "multi"} options={f.options} value={value as string | string[] | undefined} onChange={onChange} />;
    case "number":
      return (
        <div className="flex items-center gap-2">
          <Input type="number" inputMode="decimal" min={f.min} max={f.max} step={f.step ?? 1} className="h-10 w-32"
            value={typeof value === "number" ? value : ""}
            onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value.replace(",", ".")))} />
          {f.unit && <span className="text-muted-foreground">{f.unit}</span>}
        </div>
      );
    case "text":
      return <Input className="h-10" placeholder={f.placeholder} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} />;
    case "textarea":
      return <Textarea placeholder={f.placeholder} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} />;
    case "time":
      return <Input type="time" className="h-10 w-36 min-w-0 appearance-none" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} />;
    case "scale":
      return (
        <div>
          <div className="flex gap-1.5">
            {Array.from({ length: f.max - f.min + 1 }, (_, i) => f.min + i).map((n) => (
              <button key={n} type="button" aria-pressed={value === n} className={cn(chip(value === n), "flex-1 px-0")} onClick={() => onChange(n)}>{n}</button>
            ))}
          </div>
          {f.ends && <div className="mt-1 flex justify-between text-xs text-muted-foreground"><span>{f.ends[0]}</span><span>{f.ends[1]}</span></div>}
        </div>
      );
    case "pains":
      return <PainsField value={value as Pains | undefined} onChange={onChange} />;
    case "injuries":
      return <InjuriesField value={value as Record<string, Injury> | undefined} onChange={onChange} />;
    case "activities":
      return (
        <ListField<Activity> value={value as Activity[] | undefined} onChange={onChange} max={3} addLabel="Incluir atividade"
          empty="Nenhuma. Se fizer academia, corrida ou outro esporte, inclua aqui." blank={{ modalidade: "", vezes: "", minutos: "", intensidade: "" }}
          render={(a, set) => (
            <>
              <Input placeholder="Qual? (academia, corrida...)" value={a.modalidade} onChange={(e) => set({ modalidade: e.target.value })} className="h-10" />
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="Vezes/semana" inputMode="numeric" value={a.vezes} onChange={(e) => set({ vezes: e.target.value.replace(/\D/g, "") })} className="h-10" />
                <Input placeholder="Minutos" inputMode="numeric" value={a.minutos} onChange={(e) => set({ minutos: e.target.value.replace(/\D/g, "") })} className="h-10" />
              </div>
              <Chips options={INTENSITIES} value={a.intensidade} onChange={(x) => set({ intensidade: x as string })} />
            </>
          )} />
      );
    case "surgeries":
      return (
        <ListField<Surgery> value={value as Surgery[] | undefined} onChange={onChange} max={6} addLabel="Incluir cirurgia"
          empty="Nenhuma cirurgia." blank={{ tipo: "", ano: "", restricao: "" }}
          render={(c, set) => (
            <>
              <Input placeholder="Tipo / local (ex.: joelho direito)" value={c.tipo} onChange={(e) => set({ tipo: e.target.value })} className="h-10" />
              <Input placeholder="Ano" inputMode="numeric" maxLength={4} value={c.ano} onChange={(e) => set({ ano: e.target.value.replace(/\D/g, "") })} className="h-10 w-28" />
              <Input placeholder="Ficou alguma restrição? (opcional)" value={c.restricao} onChange={(e) => set({ restricao: e.target.value })} className="h-10" />
            </>
          )} />
      );
  }
}

/**
 * Anamnese em etapas (uma seção por tela). Ao avançar, confere a seção e salva o rascunho no servidor:
 * se fechar o navegador, continua de onde parou.
 */
export function AnamneseForm({ initial, kind }: { initial: Answers; kind: Kind }) {
  const router = useRouter();
  const sections = sectionsFor(kind);
  const [answers, setAnswers] = useState<Answers>(initial);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  // declaração de veracidade (especificação 5.9): caixa obrigatória antes de enviar
  const [truthful, setTruthful] = useState(false);
  const [saving, startSaving] = useTransition();
  const [sending, startSending] = useTransition();
  const top = useRef<HTMLDivElement>(null);
  const section = sections[step];
  const last = step === sections.length - 1;

  const go = (n: number) => {
    setStep(n);
    setError(null);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  function next() {
    const problem = checkSection(section, answers);
    if (problem) return setError(problem);
    startSaving(async () => {
      await saveAnamneseDraftAction(answers, kind);
    });
    go(step + 1);
  }

  function send() {
    const problem = checkSection(section, answers);
    if (problem) return setError(problem);
    if (!truthful) return setError("Marque a declaração de que as informações são verdadeiras.");
    startSending(async () => {
      const r = await submitAnamneseAction(answers, kind);
      if (!r.ok) {
        if (typeof r.step === "number") go(r.step);
        setError(r.error ?? "Não deu pra enviar agora.");
        return;
      }
      router.push("/atleta?anamnese=ok");
    });
  }

  return (
    <div ref={top} className="flex scroll-mt-4 flex-col gap-4">
      <div>
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
          <span>Etapa {step + 1} de {sections.length}</span>
          <span>{saving ? "Salvando..." : "Rascunho salvo a cada etapa"}</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-gold transition-[width] duration-300" style={{ width: `${((step + 1) / sections.length) * 100}%` }} />
        </div>
      </div>

      <div>
        <h2 className="text-xl">{section.title}</h2>
        {section.hint && <p className="text-sm text-muted-foreground">{section.hint}</p>}
      </div>

      <div className="flex flex-col gap-5">
        {section.fields.map((f) => (
          <div key={f.key} className="flex flex-col gap-2">
            {f.type !== "pains" && (
              <p className="text-sm leading-snug font-semibold">
                {f.label}
                {!f.required && !["injuries", "surgeries", "activities"].includes(f.type) && <span className="font-normal text-muted-foreground"> (opcional)</span>}
              </p>
            )}
            {f.hint && <p className="-mt-1 text-xs text-muted-foreground">{f.hint}</p>}
            <FieldInput f={f} value={answers[f.key]} onChange={(v) => { setAnswers((a) => ({ ...a, [f.key]: v })); setError(null); }} />
          </div>
        ))}
      </div>

      {error && <p role="alert" className="rounded-xl bg-destructive/15 px-3.5 py-2.5 text-sm font-semibold text-destructive">{error}</p>}

      {last && (
        <label className="flex items-start gap-2.5 rounded-xl border border-border px-3.5 py-3 text-sm">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-gold" checked={truthful}
            onChange={(e) => { setTruthful(e.target.checked); setError(null); }} />
          <span>Declaro que as informações são verdadeiras. Elas ficam só com a comissão técnica, conforme o termo de dados de saúde que aceitei na ficha.</span>
        </label>
      )}

      <div className="flex gap-2">
        {step > 0 && (
          <Button key="voltar" type="button" variant="outline" size="lg" className="h-10 px-4" onClick={() => go(step - 1)}>
            <CaretLeft className="size-5" /> Voltar
          </Button>
        )}
        {last ? (
          <Button key="enviar" type="button" variant="gold" size="lg" className="h-10 min-w-0 flex-1" disabled={sending} onClick={send}>
            {sending ? "Enviando..." : "Enviar"}
          </Button>
        ) : (
          <Button key="continuar" type="button" variant="gold" size="lg" className="h-10 min-w-0 flex-1" onClick={next}>
            Continuar <CaretRight className="size-5" />
          </Button>
        )}
      </div>
    </div>
  );
}
