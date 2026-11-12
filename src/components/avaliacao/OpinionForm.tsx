"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { saveOpinionAction } from "@/app/admin/(protected)/avaliacoes/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DERIVED, LEVELS, SKILLS, TESTS } from "@/lib/avaliacao/protocolo";
import type { Goal, Opinion } from "@/lib/data/avaliacoes";

const chip = (on: boolean) =>
  cn("min-h-10 rounded-full border px-3.5 py-1.5 text-sm font-semibold", on ? "border-primary bg-primary text-primary-foreground" : "border-input hover:border-muted-foreground/60");

const INDICATORS: [string, string][] = [
  ["livre", "Meta sem número"],
  ...DERIVED.map((d) => [d.key, d.name] as [string, string]),
  ...SKILLS.map((s) => [`media_${s.key}`, `Média de ${s.name.toLowerCase()}`] as [string, string]),
  ...TESTS.filter((t) => t.group !== "medidas").map((t) => [t.key, t.name] as [string, string]),
];

/** Parecer do professor: nível, pontos fortes e a desenvolver, metas com número e a próxima avaliação. */
export function OpinionForm({ id, initial, goals: initialGoals, nextDate, categories }: {
  id: string; initial: Opinion | null; goals: Goal[]; nextDate: string; categories: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [o, setO] = useState<Opinion>(initial ?? { level: null, suggested_category_id: null, suggested_position: null, strengths: [], improvements: [], recommendations: null });
  const [goals, setGoals] = useState<Goal[]>(initialGoals.length ? initialGoals : []);
  const [next, setNext] = useState(nextDate);
  const [pending, start] = useTransition();
  const three = (list: string[]) => [0, 1, 2].map((i) => list[i] ?? "");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-bold">Nível</p>
        <div className="flex flex-wrap gap-1.5">
          {LEVELS.map(([k, l]) => <button key={k} type="button" className={chip(o.level === k)} onClick={() => setO({ ...o, level: k })}>{l}</button>)}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-bold">Turma indicada
          <select className="h-10 rounded-field border border-input bg-card px-3 text-base font-normal" value={o.suggested_category_id ?? ""}
            onChange={(e) => setO({ ...o, suggested_category_id: e.target.value || null })}>
            <option value="">-</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">Posição sugerida
          <Input className="h-10 font-normal" value={o.suggested_position ?? ""} onChange={(e) => setO({ ...o, suggested_position: e.target.value })} />
        </label>
      </div>
      {(["strengths", "improvements"] as const).map((field) => (
        <div key={field} className="flex flex-col gap-1.5">
          <p className="text-sm font-bold">{field === "strengths" ? "Pontos fortes (até 3)" : "A desenvolver (até 3)"}</p>
          {three(o[field]).map((v, i) => (
            <Input key={i} className="h-10" value={v} placeholder={`${i + 1}.`}
              onChange={(e) => { const list = three(o[field]); list[i] = e.target.value; setO({ ...o, [field]: list }); }} />
          ))}
        </div>
      ))}

      <div className="flex flex-col gap-2">
        <p className="text-sm font-bold">Metas até a próxima avaliação</p>
        <p className="-mt-1 text-xs text-muted-foreground">Com número, a próxima avaliação marca sozinha se foi atingida. Ex.: média de recepção 2,0.</p>
        {goals.map((g, i) => (
          <div key={i} className="relative flex flex-col gap-2 rounded-2xl border border-border p-3 pr-11">
            <select className="h-10 rounded-field border border-input bg-card px-3 text-base" value={g.indicator}
              onChange={(e) => setGoals(goals.map((x, j) => (j === i ? { ...x, indicator: e.target.value } : x)))}>
              {INDICATORS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <Input className="h-10" placeholder="Meta (ex.: recepção com média 2,0)" value={g.description}
              onChange={(e) => setGoals(goals.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
            {g.indicator !== "livre" && (
              <Input className="h-10 w-36" type="number" inputMode="decimal" step="any" placeholder="Valor-alvo" value={g.target ?? ""}
                onChange={(e) => setGoals(goals.map((x, j) => (j === i ? { ...x, target: e.target.value === "" ? null : Number(e.target.value.replace(",", ".")) } : x)))} />
            )}
            <button type="button" aria-label="Remover meta" className="absolute top-2 right-2 rounded-full p-2 text-muted-foreground" onClick={() => setGoals(goals.filter((_, j) => j !== i))}>
              <Trash className="size-5" />
            </button>
          </div>
        ))}
        {goals.length < 6 && (
          <button type="button" className={cn(chip(false), "self-start")} onClick={() => setGoals([...goals, { indicator: "livre", description: "", target: null, achieved: null }])}>
            <Plus className="mr-1 inline size-4" weight="bold" /> Incluir meta
          </button>
        )}
      </div>

      <label className="flex flex-col gap-1 text-sm font-bold">Recomendações
        <Textarea className="font-normal" placeholder="ex.: fortalecimento de ombro, encaminhar para fisioterapia" value={o.recommendations ?? ""}
          onChange={(e) => setO({ ...o, recommendations: e.target.value })} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold">Próxima avaliação
        <Input type="date" className="h-10 w-full min-w-0 appearance-none font-normal sm:w-52" value={next} onChange={(e) => setNext(e.target.value)} />
      </label>

      <Button type="button" size="lg" disabled={pending} onClick={() => start(async () => {
        const r = await saveOpinionAction(id, o, goals, next || null);
        if (r.ok) { toast.success("Parecer salvo."); router.refresh(); } else toast.error(r.error ?? "Não deu pra salvar.");
      })}>
        {pending ? "Salvando..." : "Salvar parecer"}
      </Button>
    </div>
  );
}
