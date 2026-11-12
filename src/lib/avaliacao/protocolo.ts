/**
 * Protocolo da avaliação em quadra (Prof. Fagner, nov/2026) e as regras de cálculo.
 * "mdc" = menor mudança real: diferença menor que isso é erro de medida e aparece como "sem mudança"
 * (ver material ciclo 360/PESQUISA.md). null = sem número confiável, mostra só a tendência.
 */
export type TestDef = {
  key: string;
  name: string;
  unit: string;
  decimals: number;
  higherIsBetter: boolean;
  attempts: number;
  mdc: number | null;
  optional?: boolean;
  /** medida do corpo: muda, mas não tem "melhor" (sem cor de bom/ruim e sem ranking do time) */
  neutral?: boolean;
  /** teste físico: bloqueado se a triagem tem SIM e o atestado está pendente */
  physical: boolean;
  group: "medidas" | "saltos" | "agilidade" | "core" | "fundamentos";
  how: string;
};

export const TESTS: TestDef[] = [
  { key: "altura", neutral: true, name: "Altura", unit: "cm", decimals: 1, higherIsBetter: true, attempts: 1, mdc: 1, physical: false, group: "medidas", how: "Descalço, encostado na parede." },
  { key: "massa", neutral: true, name: "Massa corporal", unit: "kg", decimals: 1, higherIsBetter: true, attempts: 1, mdc: 1, physical: false, group: "medidas", how: "Balança digital, sem tênis." },
  { key: "envergadura", neutral: true, name: "Envergadura", unit: "cm", decimals: 0, higherIsBetter: true, attempts: 1, mdc: 2, physical: false, group: "medidas", how: "Braços abertos, ponta a ponta dos dedos." },
  { key: "alcance_1", neutral: true, name: "Alcance em pé (1 braço)", unit: "cm", decimals: 0, higherIsBetter: true, attempts: 1, mdc: 2, physical: false, group: "medidas", how: "De lado para a parede, braço dominante estendido. Base do salto de ataque." },
  { key: "alcance_2", neutral: true, name: "Alcance em pé (2 braços)", unit: "cm", decimals: 0, higherIsBetter: true, attempts: 1, mdc: 2, optional: true, physical: false, group: "medidas", how: "Base do salto de bloqueio." },
  { key: "alc_bloqueio", name: "Alcance de bloqueio", unit: "cm", decimals: 0, higherIsBetter: true, attempts: 3, mdc: 3, physical: true, group: "saltos", how: "Salto parado com contramovimento, duas mãos, sem balançar os braços." },
  { key: "alc_ataque", name: "Alcance de ataque", unit: "cm", decimals: 0, higherIsBetter: true, attempts: 3, mdc: 3, physical: true, group: "saltos", how: "Passada completa de ataque, uma mão." },
  { key: "cmj", name: "Salto CMJ (app)", unit: "cm", decimals: 1, higherIsBetter: true, attempts: 3, mdc: 3, optional: true, physical: true, group: "saltos", how: "My Jump 2, mãos na cintura, só a altura do salto." },
  { key: "agility_dir", name: "Pro-Agility para a direita", unit: "s", decimals: 2, higherIsBetter: false, attempts: 2, mdc: 0.1, physical: true, group: "agilidade", how: "3 linhas a 3 m (protocolo do professor): centro, um lado, o outro e volta." },
  { key: "agility_esq", name: "Pro-Agility para a esquerda", unit: "s", decimals: 2, higherIsBetter: false, attempts: 2, mdc: 0.1, physical: true, group: "agilidade", how: "Mesmo teste, saindo para a esquerda." },
  { key: "vel10", name: "Velocidade 10 m", unit: "s", decimals: 2, higherIsBetter: false, attempts: 2, mdc: 0.2, physical: true, group: "agilidade", how: "Saída parada. Com cronômetro na mão o erro é de ~0,2 s: só conta mudança maior que isso." },
  { key: "medball", name: "Arremesso de medicine ball 2 kg", unit: "m", decimals: 2, higherIsBetter: true, attempts: 3, mdc: 0.3, optional: true, physical: true, group: "core", how: "Sentado, arremesso de peito." },
  { key: "prancha", name: "Prancha ventral", unit: "s", decimals: 0, higherIsBetter: true, attempts: 1, mdc: null, physical: true, group: "core", how: "Tempo máximo com o corpo alinhado, até perder a posição." },
  { key: "toque30", name: "Toque e manchete em 30 s", unit: "toques", decimals: 0, higherIsBetter: true, attempts: 1, mdc: null, optional: true, physical: false, group: "fundamentos", how: "Toques e manchetes seguidos em 30 s; conta só os sem erro." },
  { key: "wells", name: "Sentar e alcançar (Wells)", unit: "cm", decimals: 1, higherIsBetter: true, attempts: 3, mdc: 4.5, physical: true, group: "core", how: "Banco de Wells, joelhos estendidos." },
];
export const TEST = Object.fromEntries(TESTS.map((t) => [t.key, t])) as Record<string, TestDef>;

export const SKILLS = [
  { key: "saque", name: "Saque", perfect: "bola na zona-alvo" },
  { key: "recepcao", name: "Recepção", perfect: "bola entre as posições 2 e 3" },
  { key: "levantamento", name: "Levantamento", perfect: "altura e distância certas" },
  { key: "ataque", name: "Ataque", perfect: "forte e em zona livre" },
  { key: "bloqueio", name: "Bloqueio", perfect: "bola volta para o adversário", optionalForBeginners: true },
  { key: "defesa", name: "Defesa", perfect: "bola jogável no centro" },
] as const;
export type SkillKey = (typeof SKILLS)[number]["key"];
export const SCORE_LABEL = ["Erro", "Ruim", "Boa", "Perfeita"] as const;
export const SERVE_TYPES: [string, string][] = [["baixo", "Por baixo"], ["cima", "Por cima"], ["flutuante", "Flutuante"], ["viagem", "Viagem"]];
export const TECHNIQUE: [string, string][] = [["desenvolvimento", "Em desenvolvimento"], ["adequada", "Adequada"], ["referencia", "Referência"]];
export const SKILL_EXECUTIONS = 10;

export const TACTICS: [string, string, string][] = [
  ["decisao", "Tomada de decisão", "escolhe a jogada certa"],
  ["posicionamento", "Posicionamento base", "volta à posição base"],
  ["cobertura", "Cobertura e apoio", "cobre o ataque"],
  ["leitura", "Leitura de jogo", "antecipa a jogada"],
  ["comunicacao", "Comunicação", "chama a bola, orienta"],
  ["rodizio", "Rodízio e regras", "conhece as posições"],
  ["atitude", "Atitude e compromisso", "foco e esforço"],
  ["reacao_erro", "Reação ao erro", "recupera rápido"],
];
export const TACTIC_SCALE = ["", "Raramente", "Às vezes", "Metade das vezes", "Quase sempre", "Sempre"];

export const LEVELS: [string, string][] = [["iniciante", "Iniciante"], ["intermediario", "Intermediário"], ["avancado", "Avançado"]];

// ---------- cálculos ----------

export type Attempt = { attempt: number; value: number | null; not_done_reason: string | null };

/** Melhor tentativa: maior valor (cm, m) ou menor tempo (s). */
export function best(def: TestDef, attempts: Attempt[]): number | null {
  const vals = attempts.map((a) => a.value).filter((v): v is number => typeof v === "number");
  if (!vals.length) return null;
  return def.higherIsBetter ? Math.max(...vals) : Math.min(...vals);
}

export function round(v: number, d = 2) {
  const f = 10 ** d;
  return Math.round(v * f) / f;
}

export function skillAverage(scores: number[]): number | null {
  return scores.length ? round(scores.reduce((a, b) => a + b, 0) / scores.length, 2) : null;
}

export function mean(values: (number | null | undefined)[]): number | null {
  const v = values.filter((x): x is number => typeof x === "number");
  return v.length ? round(v.reduce((a, b) => a + b, 0) / v.length, 2) : null;
}

/** Indicadores calculados de uma avaliação (o que vai para gráficos, comparação e metas). */
export type Indicators = Record<string, number | null>;

export const DERIVED: { key: string; name: string; unit: string; decimals: number; higherIsBetter: boolean; mdc: number | null; neutral?: boolean }[] = [
  { key: "imc", name: "IMC", unit: "kg/m²", decimals: 1, higherIsBetter: false, mdc: 0.5, neutral: true },
  { key: "salto_bloqueio", name: "Salto de bloqueio", unit: "cm", decimals: 0, higherIsBetter: true, mdc: 3 },
  { key: "salto_ataque", name: "Salto de ataque", unit: "cm", decimals: 0, higherIsBetter: true, mdc: 3 },
  { key: "media_tecnica", name: "Média técnica", unit: "de 3", decimals: 2, higherIsBetter: true, mdc: 0.2 },
  { key: "media_tatica", name: "Média tática", unit: "de 5", decimals: 2, higherIsBetter: true, mdc: 0.5 },
];

export function computeIndicators(
  results: Record<string, Attempt[]>,
  skills: Partial<Record<SkillKey, number[]>>,
  tactics: Record<string, number>
): Indicators {
  const out: Indicators = {};
  for (const t of TESTS) out[t.key] = best(t, results[t.key] ?? []);
  const h = out.altura, m = out.massa;
  out.imc = h && m ? round(m / (h / 100) ** 2, 1) : null;
  const base2 = out.alcance_2 ?? out.alcance_1;
  out.salto_bloqueio = out.alc_bloqueio != null && base2 != null ? out.alc_bloqueio - base2 : null;
  out.salto_ataque = out.alc_ataque != null && out.alcance_1 != null ? out.alc_ataque - out.alcance_1 : null;
  for (const s of SKILLS) out[`media_${s.key}`] = skillAverage(skills[s.key] ?? []);
  out.media_tecnica = mean(SKILLS.map((s) => out[`media_${s.key}`]));
  out.media_tatica = mean(TACTICS.map(([k]) => tactics[k]));
  return out;
}

/** Nome, unidade, sentido e menor mudança real de qualquer indicador. */
export function indicatorMeta(key: string) {
  const t = TEST[key];
  if (t) return { name: t.name, unit: t.unit, decimals: t.decimals, higherIsBetter: t.higherIsBetter, mdc: t.mdc, neutral: !!t.neutral };
  const d = DERIVED.find((x) => x.key === key);
  if (d) return d;
  const s = SKILLS.find((x) => `media_${x.key}` === key);
  if (s) return { name: `Média de ${s.name.toLowerCase()}`, unit: "de 3", decimals: 2, higherIsBetter: true, mdc: 0.3 };
  return { name: key, unit: "", decimals: 2, higherIsBetter: true, mdc: null };
}

export type Change = { diff: number; pct: number | null; status: "melhorou" | "piorou" | "sem_mudanca" | "tendencia_melhor" | "tendencia_pior" | "mudou" };

/** Comparação respeitando o erro de medida: abaixo do mdc é "sem mudança". */
export function compare(key: string, now: number | null | undefined, before: number | null | undefined): Change | null {
  if (now == null || before == null) return null;
  const meta = indicatorMeta(key);
  const diff = round(now - before, meta.decimals);
  const pct = before !== 0 ? round((diff / Math.abs(before)) * 100, 1) : null;
  const good = meta.higherIsBetter ? diff > 0 : diff < 0;
  if (diff === 0) return { diff, pct, status: "sem_mudanca" };
  // medida do corpo: só diz se mudou de verdade, sem julgar
  if (meta.neutral) return { diff, pct, status: meta.mdc !== null && Math.abs(diff) < meta.mdc ? "sem_mudanca" : "mudou" };
  if (meta.mdc === null) return { diff, pct, status: good ? "tendencia_melhor" : "tendencia_pior" };
  if (Math.abs(diff) < meta.mdc) return { diff, pct, status: "sem_mudanca" };
  return { diff, pct, status: good ? "melhorou" : "piorou" };
}

/** Percentil do atleta dentro do grupo (0 a 100), já no sentido "maior é melhor". */
export function percentile(key: string, value: number | null, group: number[]): number | null {
  const meta = indicatorMeta(key);
  if (value == null || group.length < 3 || meta.neutral) return null;
  const worse = group.filter((g) => (meta.higherIsBetter ? g < value : g > value)).length;
  const same = group.filter((g) => g === value).length;
  return Math.round(((worse + same / 2) / group.length) * 100);
}

export function fmt(key: string, v: number | null | undefined) {
  if (v == null) return "-";
  const meta = indicatorMeta(key);
  return `${v.toFixed(meta.decimals).replace(".", ",")}${meta.unit && !meta.unit.startsWith("de") ? ` ${meta.unit}` : ""}`;
}
