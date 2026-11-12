import "server-only";
import { listActiveAthletesByCategory } from "@/lib/data/athletes";
import { listAssessmentsForAthletes, type FullAssessment } from "@/lib/data/avaliacoes";
import { compare, DERIVED, indicatorMeta, SKILLS, TESTS, type Change } from "@/lib/avaliacao/protocolo";

/** Indicadores principais: o que entra nas médias da turma, no ranking e nas colunas de mudança. */
export const MAIN_KEYS = [
  "salto_ataque",
  "salto_bloqueio",
  "agility_dir",
  "agility_esq",
  "vel10",
  "wells",
  "prancha",
  "media_tecnica",
  "media_tatica",
  ...SKILLS.map((s) => `media_${s.key}`),
] as const;

/** Todos os indicadores, na ordem da planilha. */
export const ALL_KEYS: string[] = [
  ...TESTS.map((t) => t.key),
  ...DERIVED.map((d) => d.key),
  ...SKILLS.map((s) => `media_${s.key}`),
];

export type TurmaAthlete = {
  id: string;
  name: string;
  latest: FullAssessment | null;
  previous: FullAssessment | null;
  /** mudança de cada indicador principal contra a avaliação anterior */
  changes: Record<string, Change>;
  improved: number;
  worsened: number;
  highlights: string[];
  overdue: boolean;
};

export type TurmaAverage = { key: string; value: number | null; count: number };

export type TurmaOverview = {
  athletes: TurmaAthlete[];
  averages: TurmaAverage[];
};

/** Texto curto da mudança, ex.: "+5 cm salto de ataque". */
export function describeChange(key: string, c: Change): string {
  const meta = indicatorMeta(key);
  const abs = Math.abs(c.diff).toFixed(meta.decimals).replace(".", ",");
  const sign = c.diff > 0 ? "+" : "-";
  const unit = meta.unit && !meta.unit.startsWith("de") ? ` ${meta.unit}` : "";
  return `${sign}${abs}${unit} ${meta.name.charAt(0).toLowerCase()}${meta.name.slice(1)}`;
}

export async function loadTurmaOverview(categoryId: string, today: string): Promise<TurmaOverview> {
  const base = await listActiveAthletesByCategory(categoryId);
  const byAthlete = await listAssessmentsForAthletes(base.map((a) => a.id), { onlyClosed: true });
  const athletes: TurmaAthlete[] = await Promise.all(
    base.map(async (a) => {
      const closed = byAthlete.get(a.id) ?? [];
      const latest = closed[0] ?? null;
      const previous = closed[1] ?? null;
      const changes: Record<string, Change> = {};
      if (latest && previous) {
        for (const k of MAIN_KEYS) {
          const c = compare(k, latest.indicators[k], previous.indicators[k]);
          if (c) changes[k] = c;
        }
      }
      const entries = Object.entries(changes);
      const highlights = entries
        .filter(([, c]) => c.status === "melhorou")
        .sort((x, y) => Math.abs(y[1].pct ?? 0) - Math.abs(x[1].pct ?? 0))
        .slice(0, 3)
        .map(([k, c]) => describeChange(k, c));
      return {
        id: a.id,
        name: a.full_name,
        latest,
        previous,
        changes,
        improved: entries.filter(([, c]) => c.status === "melhorou").length,
        worsened: entries.filter(([, c]) => c.status === "piorou").length,
        highlights,
        overdue: !!latest?.next_date && latest.next_date < today,
      };
    })
  );

  const averages: TurmaAverage[] = MAIN_KEYS.map((key) => {
    const vals = athletes.map((a) => a.latest?.indicators[key]).filter((v): v is number => typeof v === "number");
    const meta = indicatorMeta(key);
    const f = 10 ** meta.decimals;
    return { key, count: vals.length, value: vals.length ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * f) / f : null };
  });

  return { athletes, averages };
}
