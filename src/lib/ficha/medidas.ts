/**
 * Medidas físicas da ficha técnica: o que a comissão mede e o que sai de conta.
 * Sem banco aqui: serve ao servidor e ao formulário (que mostra IMC e impulsão ao vivo).
 * Ideia dos campos: wger (peso, % de gordura, massa magra, altura) e openGym (peso ao longo do tempo),
 * mais os alcances que importam no vôlei. Só conceito, nenhum código copiado.
 */

export const FAT_METHODS = ["bioimpedancia", "adipometro", "outro"] as const;
export type FatMethod = (typeof FAT_METHODS)[number];
export const FAT_METHOD_LABELS: Record<FatMethod, string> = {
  bioimpedancia: "Bioimpedância (balança)",
  adipometro: "Adipômetro (dobras)",
  outro: "Outro",
};

/** Campos que a comissão digita (as colunas da tabela athlete_measurements). */
export const INPUT_FIELDS = [
  { key: "weight_kg", label: "Peso", unit: "kg", decimals: 1, min: 20, max: 250, group: "corpo" },
  { key: "height_cm", label: "Altura", unit: "cm", decimals: 0, min: 100, max: 230, group: "corpo" },
  { key: "body_fat_pct", label: "Gordura", unit: "%", decimals: 1, min: 2, max: 70, group: "corpo" },
  { key: "waist_cm", label: "Cintura", unit: "cm", decimals: 0, min: 40, max: 200, group: "corpo" },
  { key: "standing_reach_cm", label: "Alcance em pé", unit: "cm", decimals: 0, min: 120, max: 320, group: "alcance" },
  { key: "attack_reach_cm", label: "Alcance de ataque", unit: "cm", decimals: 0, min: 120, max: 400, group: "alcance" },
  { key: "block_reach_cm", label: "Alcance de bloqueio", unit: "cm", decimals: 0, min: 120, max: 400, group: "alcance" },
] as const;

export type InputKey = (typeof INPUT_FIELDS)[number]["key"];

export type Measurement = {
  id: string;
  athlete_id: string;
  measured_on: string;
  body_fat_method: FatMethod | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
} & Record<InputKey, number | null>;

/** O que aparece na ficha: os campos digitados e os calculados, na ordem da tela. */
export const SUMMARY_FIELDS = [
  { key: "weight_kg", label: "Peso", unit: "kg", decimals: 1 },
  { key: "height_cm", label: "Altura", unit: "cm", decimals: 0 },
  { key: "imc", label: "IMC", unit: "", decimals: 1 },
  { key: "body_fat_pct", label: "Gordura", unit: "%", decimals: 1 },
  { key: "lean_mass_kg", label: "Massa magra", unit: "kg", decimals: 1 },
  { key: "waist_cm", label: "Cintura", unit: "cm", decimals: 0 },
  { key: "standing_reach_cm", label: "Alcance em pé", unit: "cm", decimals: 0 },
  { key: "attack_reach_cm", label: "Alcance de ataque", unit: "cm", decimals: 0 },
  { key: "block_reach_cm", label: "Alcance de bloqueio", unit: "cm", decimals: 0 },
  { key: "attack_jump_cm", label: "Impulsão de ataque", unit: "cm", decimals: 0 },
  { key: "block_jump_cm", label: "Impulsão de bloqueio", unit: "cm", decimals: 0 },
] as const;

export type SummaryKey = (typeof SUMMARY_FIELDS)[number]["key"];
export type MeasurementSummary = Record<SummaryKey, number | null>;

/** Os que valem um gráfico de evolução (altura e alcance em pé quase não mudam em adulto). */
export const CHART_KEYS: SummaryKey[] = ["weight_kg", "body_fat_pct", "waist_cm", "attack_jump_cm", "block_jump_cm"];

function round(value: number, decimals: number) {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

/**
 * Resume uma medição. Altura e alcance em pé quase não mudam: se esta medição não trouxe,
 * usa o último valor conhecido (`carry`) para o IMC e a impulsão continuarem saindo.
 */
export function summarizeMeasurement(
  m: Record<InputKey, number | null>,
  carry: { height_cm: number | null; standing_reach_cm: number | null } = { height_cm: null, standing_reach_cm: null }
): MeasurementSummary {
  const height = m.height_cm ?? carry.height_cm;
  const standing = m.standing_reach_cm ?? carry.standing_reach_cm;
  const imc = m.weight_kg != null && height ? round(m.weight_kg / (height / 100) ** 2, 1) : null;
  const lean = m.weight_kg != null && m.body_fat_pct != null ? round(m.weight_kg * (1 - m.body_fat_pct / 100), 1) : null;
  return {
    weight_kg: m.weight_kg,
    height_cm: m.height_cm,
    imc,
    body_fat_pct: m.body_fat_pct,
    lean_mass_kg: lean,
    waist_cm: m.waist_cm,
    standing_reach_cm: m.standing_reach_cm,
    attack_reach_cm: m.attack_reach_cm,
    block_reach_cm: m.block_reach_cm,
    attack_jump_cm: m.attack_reach_cm != null && standing != null ? round(m.attack_reach_cm - standing, 0) : null,
    block_jump_cm: m.block_reach_cm != null && standing != null ? round(m.block_reach_cm - standing, 0) : null,
  };
}

/**
 * Resumo de cada medição (da mais nova para a mais antiga), carregando altura e alcance em pé
 * das medições anteriores quando faltarem.
 */
export function summarizeAll(measurements: Measurement[]): MeasurementSummary[] {
  const result: MeasurementSummary[] = new Array(measurements.length);
  let carry = { height_cm: null as number | null, standing_reach_cm: null as number | null };
  for (let i = measurements.length - 1; i >= 0; i--) {
    const m = measurements[i];
    result[i] = summarizeMeasurement(m, carry);
    carry = {
      height_cm: m.height_cm ?? carry.height_cm,
      standing_reach_cm: m.standing_reach_cm ?? carry.standing_reach_cm,
    };
  }
  return result;
}

/** "78,4 kg", "24,1", "-" quando não tem. */
export function formatMeasure(value: number | null | undefined, decimals: number, unit = ""): string {
  if (value == null) return "-";
  const n = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
  return unit ? `${n}${unit === "%" ? "" : " "}${unit}` : n;
}

/** Aceita "78,4", "78.4" e " 78 "; vazio vira null; texto que não é número vira NaN (o zod barra). */
export function parseDecimal(raw: string): number | null {
  const s = raw.trim().replace(",", ".");
  if (!s) return null;
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : Number.NaN;
}

/** "+1,2 kg", "−3 cm" (sinal de menos de verdade), "=" ou null quando não dá pra comparar. */
export function formatMeasureDelta(current: number | null, previous: number | null, decimals: number, unit = ""): string | null {
  if (current == null || previous == null) return null;
  const diff = Math.round((current - previous) * 10 ** decimals) / 10 ** decimals;
  if (diff === 0) return "=";
  return `${diff > 0 ? "+" : "−"}${formatMeasure(Math.abs(diff), decimals, unit)}`;
}
