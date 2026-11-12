import { cashBook, type CashEntry } from "@/lib/data/finance";
import { todayInSaoPaulo } from "@/lib/utils/format";

/** Mês da URL (?mes=AAAA-MM). Qualquer coisa fora do formato volta para o mês atual. */
export function parseMonth(raw: string | null | undefined): string {
  return raw && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) ? raw : todayInSaoPaulo().slice(0, 7);
}

export const KIND_LABEL: Record<CashEntry["kind"], string> = { mensalidade: "Mensalidade", patrocinio: "Patrocínio", entrada: "Outra entrada", gasto: "Gasto" };

export type NumberedEntry = CashEntry & { n: number; balance: number };

/** Livro caixa com Nº de ordem (1, 2, 3...) dentro do mês e o saldo acumulado depois de cada lançamento. */
export async function numberedCashBook(yyyyMm: string) {
  const book = await cashBook(yyyyMm);
  let balance = book.opening;
  const entries: NumberedEntry[] = book.entries.map((e, i) => {
    balance += e.amount;
    return { ...e, n: i + 1, balance };
  });
  return { ...book, entries };
}

export const fileExt = (path: string) => path.split(".").pop()?.toLowerCase() ?? "bin";

/** Sem acento, sem espaço, só letras, números e hífen (nome seguro dentro do .zip). */
export function slug(text: string, max = 30): string {
  const s = text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return (s.slice(0, max) || "sem-nome").replace(/-+$/, "");
}
