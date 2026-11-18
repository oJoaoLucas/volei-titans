import type { Category } from "@/lib/types";

export type SiteTurma = {
  id: string;
  /** nome curto pro site, sem os dias ("30+ Feminino") */
  label: string;
  naipe: "feminino" | "masculino" | null;
  days: number[];
  /** "19h30" quando a turma tem horário cadastrado */
  time: string | null;
  /** Titans Teens (12 a 15 anos): não tem aula experimental, tem lista de espera */
  teens: boolean;
};

export const WEEKDAYS_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;
export const WEEKDAYS_LONG = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"] as const;

function formatTime(time: string | null): string | null {
  if (!time) return null;
  const [h, m] = time.split(":");
  return m && m !== "00" ? `${Number(h)}h${m}` : `${Number(h)}h`;
}

// Um dia da semana escrito por inteiro ou abreviado ("Seg", "Quarta", "Sábado", "Terça-feira").
// Lista fechada de palavras: "Quadra" ou "Terceira" não são dias e ficam no nome.
const DAY = "(?:seg(?:unda)?|ter(?:[çc]a)?|qua(?:rta)?|qui(?:nta)?|sex(?:ta)?|s[áa]b(?:ado)?|dom(?:ingo)?)(?:-feira)?";
// um ou mais dias seguidos, separados por "/", "," ou " e " ("Seg/Qua", "Terça e Quinta")
const DAYS_IN_NAME = new RegExp(`(?<!\\p{L})${DAY}(?:\\s*(?:/|,|\\se\\s)\\s*${DAY})*(?!\\p{L})`, "giu");

// No painel a turma dos jovens se chama "Sub 12+ ..."; o time divulga como "Titans Teens".
// Só "Sub 12+" (com o mais) e "Teens" contam: um "Sub 15" criado depois continua com o próprio nome.
const TEENS_IN_NAME = /^\s*sub[\s-]*12\s*\+|teens/i;

/**
 * Turmas que aparecem no site: ativas, com dia de treino e sem a Comissão Técnica.
 * O nome no painel costuma trazer os dias ("30+ Feminino Seg/Qua"); no site os dias aparecem no
 * quadro da semana, então eles saem do rótulo.
 */
export function toSiteTurmas(categories: Category[]): SiteTurma[] {
  return categories
    .filter((c) => c.active && c.training_days.length > 0 && !/comiss/i.test(c.name))
    .map((c) => {
      const naipe: SiteTurma["naipe"] = /femin/i.test(c.name) ? "feminino" : /mascul/i.test(c.name) ? "masculino" : null;
      const teens = TEENS_IN_NAME.test(c.name);
      const clean = c.name.replace(DAYS_IN_NAME, "").replace(/\s{2,}/g, " ").trim() || c.name;
      // "Sub 12+ Feminino" vira "Titans Teens Feminino"; se a turma já se chamar Teens no painel, fica como está
      const label = teens && !/teens/i.test(clean) ? clean.replace(/^\s*sub[\s-]*12\s*\+\s*/i, "Titans Teens ").trim() : clean;
      return { id: c.id, label, naipe, days: [...c.training_days].sort(), time: formatTime(c.training_time), teens };
    })
    .sort((a, b) => a.days[0] - b.days[0] || a.label.localeCompare(b.label, "pt-BR"));
}

/** "segunda e quarta", "sexta", "segunda, quarta e sexta" */
export function daysInWords(days: number[]): string {
  const names = days.map((d) => WEEKDAYS_LONG[d]);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}

/** "na segunda e na quarta", "no sábado": cada dia com o artigo certo */
export function daysWithArticles(days: number[]): string {
  const parts = days.map((d) => `${d === 0 || d === 6 ? "no" : "na"} ${WEEKDAYS_LONG[d]}`);
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}
