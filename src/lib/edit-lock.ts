// Trava de edição (igual à da OS no sistema do Jura): quem está com o atleta aberto para editar.
// Regra pura; o canal em tempo real fica em src/components/admin/EditLock.tsx.
// Sem tabela no banco: a "trava" é a presença de cada janela num canal por atleta e some sozinha
// quando a janela fecha ou a internet cai.

export type Presence = {
  session: string;
  /** papel de quem abriu (Admin, Comissão técnica...). Nada de dado pessoal: o canal é público. */
  who: string;
  /** "no celular" ou "no computador" */
  device: string;
  /** instante (ms) em que essa janela pegou a edição */
  since: number;
  /** true = clicou em "Destravar e assumir"; vale mais que quem abriu antes */
  tookOver?: boolean;
};

/**
 * Quem manda: o último que assumiu à força; se ninguém assumiu, quem abriu primeiro.
 * Empate desempata pela sessão, para todas as janelas chegarem no mesmo resultado.
 */
export function pickOwner(list: Presence[]): Presence | null {
  if (list.length === 0) return null;
  const took = list.filter((p) => p.tookOver);
  if (took.length > 0) return [...took].sort((a, b) => b.since - a.since || a.session.localeCompare(b.session))[0];
  return [...list].sort((a, b) => a.since - b.since || a.session.localeCompare(b.session))[0];
}

export function lockState(list: Presence[], mySession: string): { state: "livre" | "dono" | "de_outro"; owner: Presence | null } {
  const owner = pickOwner(list);
  if (!owner) return { state: "livre", owner: null };
  return { state: owner.session === mySession ? "dono" : "de_outro", owner };
}
