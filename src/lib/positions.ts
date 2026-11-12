/** Posições em quadra do atleta (usadas no cadastro). As chaves vão para o banco: não renomeie. */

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
