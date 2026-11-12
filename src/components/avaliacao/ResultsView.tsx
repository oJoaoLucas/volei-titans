import { ArrowDownRight, ArrowUpRight, CalendarCheck, Equals, Target } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { compare, indicatorMeta, percentile, SKILLS, type Change, type Indicators } from "@/lib/avaliacao/protocolo";
import type { Goal } from "@/lib/data/avaliacoes";
import { formatDate } from "@/lib/utils/format";

export type Frequency = { since: string; until: string; presente: number; total: number; pct: number | null };

const GROUPS: { title: string; keys: string[] }[] = [
  { title: "Corpo e saltos", keys: ["altura", "massa", "imc", "envergadura", "salto_bloqueio", "salto_ataque", "cmj"] },
  { title: "Agilidade e velocidade", keys: ["agility_dir", "agility_esq", "vel10"] },
  { title: "Core e flexibilidade", keys: ["prancha", "wells", "medball"] },
  { title: "Fundamentos (0 a 3)", keys: [...SKILLS.map((s) => `media_${s.key}`), "media_tecnica"] },
  { title: "Controle de bola", keys: ["toque30"] },
  { title: "Tática (1 a 5)", keys: ["media_tatica"] },
];

function ChangeTag({ c, label }: { c: Change | null; label: string }) {
  if (!c) return null;
  const good = c.status === "melhorou" || c.status === "tendencia_melhor";
  const bad = c.status === "piorou" || c.status === "tendencia_pior";
  const Icon = c.status === "sem_mudanca" ? Equals : c.diff > 0 ? ArrowUpRight : ArrowDownRight;
  const sign = c.diff > 0 ? "+" : "";
  return (
    <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-bold",
      good ? "bg-success/15 text-success" : bad ? "bg-destructive/10 text-destructive" : "bg-secondary text-secondary-foreground")}>
      <Icon className="size-3.5" weight="bold" />
      {label} {c.status === "sem_mudanca" ? "sem mudança" : `${sign}${String(c.diff).replace(".", ",")}`}
      {(c.status === "tendencia_melhor" || c.status === "tendencia_pior") && " (tendência)"}
    </span>
  );
}

/**
 * Resultado de uma avaliação: valor, mudança em relação à anterior e à 1ª (respeitando o erro de cada teste:
 * abaixo dele é "sem mudança") e posição dentro do time (mesmo sexo, só quando há 3 ou mais atletas).
 */
export function ResultsView({ now, previous, first, team, goalsChecked, frequency }: {
  now: Indicators;
  previous: Indicators | null;
  first: Indicators | null;
  team: Indicators[];
  goalsChecked?: Goal[];
  /** presença nos treinos no período desde a avaliação anterior (ou nos 90 dias antes da 1ª) */
  frequency?: Frequency | null;
}) {
  const dir = now.agility_dir, esq = now.agility_esq;
  return (
    <div className="flex flex-col gap-3">
      {frequency && (
        <section className="rounded-2xl border border-border bg-card px-4 py-3.5">
          <h3 className="flex items-center gap-2 text-xl"><CalendarCheck className="size-5 text-gold" weight="duotone" /> Frequência nos treinos</h3>
          {frequency.total === 0 ? (
            <p className="mt-1 text-sm text-muted-foreground">Nenhuma chamada fechada entre {formatDate(frequency.since)} e {formatDate(frequency.until)}.</p>
          ) : (
            <p className="mt-1 text-sm">
              <span className="font-heading text-xl">{frequency.pct}%</span>
              <span className="ml-2 text-muted-foreground">{frequency.presente} de {frequency.total} treinos, de {formatDate(frequency.since)} a {formatDate(frequency.until)}</span>
            </p>
          )}
        </section>
      )}
      {goalsChecked && goalsChecked.length > 0 && (
        <section className="rounded-2xl border border-border bg-card px-4 py-3.5">
          <h3 className="flex items-center gap-2 text-xl"><Target className="size-5 text-gold" weight="duotone" /> Metas da avaliação anterior</h3>
          <ul className="mt-1.5 flex flex-col gap-1 text-sm">
            {goalsChecked.map((g, i) => (
              <li key={g.id ?? i} className="flex items-start justify-between gap-2">
                <span>{g.description}</span>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-bold",
                  g.achieved === true ? "bg-success/15 text-success" : g.achieved === false ? "bg-destructive/10 text-destructive" : "bg-secondary")}>
                  {g.achieved === true ? "Atingida" : g.achieved === false ? "Não atingida" : "Sem número"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {GROUPS.map((g) => {
        const rows = g.keys.filter((k) => now[k] != null);
        if (!rows.length) return null;
        return (
          <section key={g.title} className="rounded-2xl border border-border bg-card px-4 py-3.5">
            <h3 className="text-xl">{g.title}</h3>
            <ul className="mt-1 divide-y divide-border">
              {rows.map((k) => {
                const meta = indicatorMeta(k);
                const pct = percentile(k, now[k] ?? null, team.map((t) => t[k]).filter((v): v is number => typeof v === "number"));
                return (
                  <li key={k} className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-baseline justify-between gap-2 sm:block">
                      <span className="text-sm font-semibold">{meta.name}</span>
                      <span className="sm:ml-2">
                        <span className="font-heading text-xl">{now[k]!.toFixed(meta.decimals).replace(".", ",")}</span>
                        <span className="ml-1 text-xs text-muted-foreground">{meta.unit}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <ChangeTag c={compare(k, now[k], previous?.[k])} label="anterior" />
                      {first && first !== previous && <ChangeTag c={compare(k, now[k], first?.[k])} label="1ª" />}
                      {pct != null && <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">melhor que {pct}% do time</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
            {g.title === "Agilidade e velocidade" && dir != null && esq != null && (
              <p className="mt-1 text-sm text-muted-foreground">
                {dir === esq ? "Os dois lados empataram no Pro-Agility." : (
                  <>Melhor lado no Pro-Agility: <strong className="text-foreground">{dir < esq ? "direita" : "esquerda"}</strong>, {Math.abs(dir - esq).toFixed(2).replace(".", ",")} s mais rápido que o outro.</>
                )}
              </p>
            )}
          </section>
        );
      })}
      <p className="text-xs text-muted-foreground">
        &quot;Sem mudança&quot; quer dizer que a diferença é menor que o erro de medida do teste. Comparação com o time só com atletas do mesmo sexo e com 3 ou mais avaliados.
      </p>
    </div>
  );
}
