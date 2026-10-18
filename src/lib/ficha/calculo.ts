/**
 * Contas da ficha técnica, sem banco: servem ao servidor e ao formulário (que mostra a nota ao vivo).
 * Regra combinada com o João (18/10/2026):
 * - fundamento = média dos critérios avaliados dele; nenhum avaliado = sem nota (não é zero);
 * - nota geral = média simples dos fundamentos que têm nota (líbero sem ataque fica sem ataque, e pronto);
 * - variação usa as notas já arredondadas, para a conta bater com o que aparece na tela.
 */
import { FUNDAMENTOS, fundamentoOf } from "./fundamentos";

/** chave do critério -> nota de 0 a 10 */
export type Scores = Record<string, number>;

/** chave do fundamento -> nota (null = não avaliado) */
export type FundamentoScores = Record<string, number | null>;

export type Evaluation = {
  id: string;
  athlete_id: string;
  evaluated_on: string;
  evaluator_athlete_id: string | null;
  evaluator_name: string | null;
  position: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  scores: Scores;
};

/** Uma casa decimal, para todas as contas e telas usarem o mesmo número. */
export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

export function fundamentoScores(scores: Scores): FundamentoScores {
  const buckets: Record<string, number[]> = {};
  for (const [key, score] of Object.entries(scores)) {
    (buckets[fundamentoOf(key)] ??= []).push(score);
  }
  const result: FundamentoScores = {};
  for (const f of FUNDAMENTOS) {
    const m = mean(buckets[f.key] ?? []);
    result[f.key] = m === null ? null : round1(m);
  }
  return result;
}

export function overallScore(byFundamento: FundamentoScores): number | null {
  const m = mean(Object.values(byFundamento).filter((v): v is number => v !== null));
  return m === null ? null : round1(m);
}

/** Notas de uma avaliação já resumidas: por fundamento e geral. */
export function summarize(scores: Scores): { fundamentos: FundamentoScores; overall: number | null } {
  const fundamentos = fundamentoScores(scores);
  return { fundamentos, overall: overallScore(fundamentos) };
}

/** Diferença entre duas notas; null se faltar um dos lados. */
export function delta(current: number | null | undefined, previous: number | null | undefined): number | null {
  if (current == null || previous == null) return null;
  return round1(current - previous);
}

const numberFormat = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** "7,4" ou "-" quando não tem nota. */
export function formatScore(value: number | null | undefined): string {
  return value == null ? "-" : numberFormat.format(value);
}

/** "+0,8", "−0,5" (sinal de menos de verdade), "=" ou "-" quando não dá pra comparar. */
export function formatDelta(value: number | null): string {
  if (value === null) return "-";
  if (value === 0) return "=";
  return `${value > 0 ? "+" : "−"}${numberFormat.format(Math.abs(value))}`;
}

/** Mais recente primeiro (data da avaliação e, no mesmo dia, a gravada por último). */
export function byNewest(a: Pick<Evaluation, "evaluated_on" | "created_at">, b: Pick<Evaluation, "evaluated_on" | "created_at">) {
  return b.evaluated_on.localeCompare(a.evaluated_on) || b.created_at.localeCompare(a.created_at);
}

/** Última avaliação de cada mês ("2026-10" -> avaliação), do mês mais novo ao mais antigo. */
export function latestPerMonth<T extends Pick<Evaluation, "evaluated_on" | "created_at">>(evaluations: T[]): Map<string, T> {
  const map = new Map<string, T>();
  for (const e of [...evaluations].sort(byNewest)) {
    const month = e.evaluated_on.slice(0, 7);
    if (!map.has(month)) map.set(month, e);
  }
  return map;
}

export type GroupAverage = Record<string, { value: number | null; count: number }>;

/**
 * Média do grupo por fundamento e geral ("geral"), a partir do resumo de cada atleta.
 * `count` diz quantas atletas entraram em cada conta (nem toda atleta tem nota em tudo).
 */
export function groupAverage(summaries: { fundamentos: FundamentoScores; overall: number | null }[]): GroupAverage {
  const result: GroupAverage = {};
  for (const key of [...FUNDAMENTOS.map((f) => f.key), "geral"]) {
    const values = summaries
      .map((s) => (key === "geral" ? s.overall : s.fundamentos[key]))
      .filter((v): v is number => v !== null);
    const m = mean(values);
    result[key] = { value: m === null ? null : round1(m), count: values.length };
  }
  return result;
}

/**
 * Ordena do maior para o menor; empate divide a mesma colocação (1, 1, 3).
 * Quem não tem nota fica de fora (a tela lista à parte).
 */
export function rank<T>(items: T[], valueOf: (item: T) => number | null): { item: T; value: number; place: number }[] {
  const scored = items
    .map((item) => ({ item, value: valueOf(item) }))
    .filter((x): x is { item: T; value: number } => x.value !== null)
    .sort((a, b) => b.value - a.value);
  return scored.map((x, i) => {
    const firstEqual = scored.findIndex((y) => y.value === x.value);
    return { ...x, place: (firstEqual === -1 ? i : firstEqual) + 1 };
  });
}

const SHORT_MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "2026-10" -> "out/26" (eixo do gráfico e listas curtas). */
export function shortMonthLabel(month: string): string {
  return `${SHORT_MONTHS[Number(month.slice(5, 7)) - 1]}/${month.slice(2, 4)}`;
}
