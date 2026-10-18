/**
 * Catálogo da ficha técnica: fundamentos, critérios e posições.
 * As chaves (`saque.regularidade`) vão para o banco, então NUNCA renomeie uma chave já usada:
 * para mudar o texto, mude só o `label`; para tirar um critério do formulário, marque `retired`
 * (as notas antigas continuam valendo no histórico).
 */

export const POSITIONS = ["levantador", "oposto", "ponteiro", "central", "libero", "universal"] as const;
export type Position = (typeof POSITIONS)[number];

export const POSITION_LABELS: Record<Position, string> = {
  levantador: "Levantador(a)",
  oposto: "Oposto(a)",
  ponteiro: "Ponteiro(a)",
  central: "Central",
  libero: "Líbero",
  universal: "Universal",
};

export type Criterion = {
  key: string;
  label: string;
  /** fora do formulário novo; as notas antigas continuam nas contas */
  retired?: boolean;
};

export type Fundamento = {
  key: string;
  label: string;
  /** rótulo curto para os eixos do radar e as listas apertadas do celular */
  short: string;
  criteria: Criterion[];
};

export const FUNDAMENTOS: Fundamento[] = [
  {
    key: "saque",
    label: "Saque",
    short: "Saque",
    criteria: [
      { key: "saque.regularidade", label: "Regularidade (acerto)" },
      { key: "saque.dificuldade", label: "Dificuldade (força ou flutuante)" },
      { key: "saque.direcao", label: "Direção" },
    ],
  },
  {
    key: "recepcao",
    label: "Recepção",
    short: "Recepção",
    criteria: [
      { key: "recepcao.precisao", label: "Precisão na zona de levantamento" },
      { key: "recepcao.deslocamento", label: "Deslocamento e leitura" },
    ],
  },
  {
    key: "levantamento",
    label: "Passe e levantamento",
    short: "Levant.",
    criteria: [
      { key: "levantamento.precisao", label: "Precisão" },
      { key: "levantamento.toque", label: "Técnica do toque" },
      { key: "levantamento.decisao", label: "Decisão (pra quem levantar)" },
    ],
  },
  {
    key: "ataque",
    label: "Ataque",
    short: "Ataque",
    criteria: [
      { key: "ataque.tecnica", label: "Técnica (passada e braço)" },
      { key: "ataque.variacao", label: "Variação de golpes" },
      { key: "ataque.leitura_bloqueio", label: "Leitura do bloqueio" },
    ],
  },
  {
    key: "bloqueio",
    label: "Bloqueio",
    short: "Bloqueio",
    criteria: [
      { key: "bloqueio.tempo", label: "Tempo de salto" },
      { key: "bloqueio.maos", label: "Posição das mãos" },
      { key: "bloqueio.deslocamento", label: "Deslocamento lateral" },
    ],
  },
  {
    key: "defesa",
    label: "Defesa",
    short: "Defesa",
    criteria: [
      { key: "defesa.base", label: "Base e postura" },
      { key: "defesa.leitura", label: "Leitura do atacante" },
      { key: "defesa.cobertura", label: "Cobertura" },
    ],
  },
  {
    key: "tatico",
    label: "Tático e posicionamento",
    short: "Tático",
    criteria: [
      { key: "tatico.rodizio", label: "Rodízio e posição em quadra" },
      { key: "tatico.comunicacao", label: "Comunicação" },
      { key: "tatico.leitura_jogo", label: "Leitura de jogo" },
    ],
  },
];

export const FUNDAMENTO_KEYS = FUNDAMENTOS.map((f) => f.key);

/** Todas as chaves que o banco aceita (inclusive as aposentadas, para editar avaliação antiga). */
export const CRITERION_KEYS = new Set(FUNDAMENTOS.flatMap((f) => f.criteria.map((c) => c.key)));

export function fundamentoOf(criterionKey: string): string {
  return criterionKey.split(".")[0];
}

/** Faixas mostradas no formulário para avaliadores diferentes darem notas parecidas. */
export const SCORE_BANDS = [
  { min: 0, max: 3, label: "começando" },
  { min: 4, max: 6, label: "em evolução" },
  { min: 7, max: 8, label: "bom" },
  { min: 9, max: 10, label: "referência" },
] as const;

export function scoreBand(score: number): string {
  return SCORE_BANDS.find((b) => score >= b.min && score <= b.max)?.label ?? "";
}
