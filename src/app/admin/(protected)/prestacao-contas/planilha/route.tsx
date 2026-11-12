import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/session";
import { MONEY } from "@/lib/auth/roles";
import { categoryLabel, incomeCategoryLabel, listExpenses, listOtherIncomes, methodLabel } from "@/lib/data/finance";
import { addSummary, addTable, newWorkbook, workbookBuffer, xDate, XLSX_TYPE } from "@/lib/export/xlsx";
import { MONTH_NAMES, todayInSaoPaulo } from "@/lib/utils/format";
import { KIND_LABEL, numberedCashBook, parseMonth } from "../ledger";

/** Prestação de contas do mês em Excel: resumo, livro caixa e uma aba para cada tipo de lançamento. */
export async function GET(request: NextRequest) {
  await requireSession(MONEY);
  const yyyyMm = parseMonth(request.nextUrl.searchParams.get("mes"));
  const today = todayInSaoPaulo();
  const [book, expenses, incomes] = await Promise.all([numberedCashBook(yyyyMm), listExpenses(yyyyMm), listOtherIncomes(yyyyMm)]);
  const period = `${MONTH_NAMES[Number(yyyyMm.slice(5, 7)) - 1]} de ${yyyyMm.slice(0, 4)}`;
  const noReceipt = book.entries.filter((e) => !e.receipt_path);
  const paid = book.feesOfMonth.filter((f) => f.status === "pago");
  const situation = (f: (typeof book.feesOfMonth)[number]) => (f.status === "pago" ? "Pago" : f.due_date < today ? "Atrasado" : "Pendente");

  const wb = newWorkbook();
  addSummary(wb, {
    title: "Prestação de contas",
    subtitle: period,
    items: [
      { label: "Saldo anterior", value: book.opening, type: "money" },
      { label: "+ Mensalidades", value: book.inFees, type: "money", tone: "ok" },
      { label: "+ Patrocínios", value: book.inSponsors, type: "money", tone: "ok" },
      { label: "+ Outras entradas", value: book.inOther, type: "money", tone: "ok" },
      { label: "= Total de entradas", value: book.inFees + book.inSponsors + book.inOther, type: "money" },
      { label: "− Gastos", value: book.out, type: "money", tone: "bad" },
      { label: "Saldo final", value: book.closing, type: "money", strong: true },
      { label: "Lançamentos no mês", value: book.entries.length, type: "int" },
      { label: "Sem comprovante", value: noReceipt.length, type: "int", tone: noReceipt.length ? "warn" : "ok" },
      { label: "Mensalidades pagas", value: `${paid.length} de ${book.feesOfMonth.length}` },
    ],
    note: "Regime de caixa: vale a data em que o dinheiro entrou ou saiu. O saldo conta desde o começo do sistema. O número de cada lançamento é o mesmo do arquivo de comprovantes (.zip).",
  });

  addTable(wb, {
    name: "Livro caixa",
    title: "Livro caixa",
    subtitle: period,
    columns: [
      { header: "Nº", type: "int", width: 6 },
      { header: "Data", type: "date" },
      { header: "Tipo", type: "center" },
      { header: "Quem" },
      { header: "Detalhe" },
      { header: "Forma", type: "center" },
      { header: "Entrada", type: "money", total: "sum" },
      { header: "Saída", type: "money", total: "sum" },
      { header: "Saldo", type: "money" },
      { header: "Comprovante", type: "center" },
    ],
    rows: book.entries.map((e) => [
      e.n, xDate(e.date), KIND_LABEL[e.kind], e.who, e.detail, e.method ? methodLabel(e.method) : null,
      e.amount > 0 ? e.amount : null, e.amount < 0 ? -e.amount : null, e.balance, e.receipt_path ? `nº ${e.n}` : "falta",
    ]),
    totalLabel: "Total do mês",
    tone: (i, v) => (i === 6 && v ? "ok" : i === 7 && v ? "bad" : i === 9 && v === "falta" ? "warn" : i === 8 && typeof v === "number" && v < 0 ? "bad" : null),
    empty: "Nenhuma entrada ou saída neste mês.",
  });

  addTable(wb, {
    name: "Mensalidades",
    title: "Mensalidades do mês",
    subtitle: period,
    columns: [
      { header: "Atleta" },
      { header: "Valor", type: "money", total: "sum" },
      { header: "Vencimento", type: "date" },
      { header: "Situação", type: "center" },
      { header: "Pago em", type: "date" },
      { header: "Forma", type: "center" },
      { header: "Comprovante", type: "center" },
    ],
    rows: book.feesOfMonth.map((f) => [
      f.name, f.amount, xDate(f.due_date), situation(f), xDate(f.paid_at), f.status === "pago" && f.method ? methodLabel(f.method) : null,
      f.status === "pago" ? (f.receipt_path ? "sim" : "falta") : null,
    ]),
    tone: (i, v) => (i === 3 ? (v === "Pago" ? "ok" : v === "Atrasado" ? "bad" : "warn") : i === 6 && v === "falta" ? "warn" : null),
    empty: "Nenhuma mensalidade lançada para este mês.",
  });

  addTable(wb, {
    name: "Gastos",
    title: "Gastos",
    subtitle: period,
    columns: [
      { header: "Data", type: "date" },
      { header: "O que" },
      { header: "Onde" },
      { header: "Categoria", type: "center" },
      { header: "Forma", type: "center" },
      { header: "Valor", type: "money", total: "sum" },
      { header: "Comprovante", type: "center" },
      { header: "Observação" },
    ],
    rows: [...expenses].sort((a, b) => a.spent_on.localeCompare(b.spent_on)).map((e) => [
      xDate(e.spent_on), e.description, e.place, categoryLabel(e.category), e.payment_method ? methodLabel(e.payment_method) : null, e.amount, e.receipt_path ? "sim" : "falta", e.notes,
    ]),
    tone: (i, v) => (i === 6 && v === "falta" ? "warn" : null),
    empty: "Nenhum gasto neste mês.",
  });

  addTable(wb, {
    name: "Gastos por categoria",
    title: "Gastos por categoria",
    subtitle: period,
    columns: [{ header: "Categoria" }, { header: "Total", type: "money", total: "sum" }, { header: "% do mês", type: "percent" }],
    rows: book.byCategory.sort((a, b) => b.total - a.total).map((c) => [c.label, c.total, book.out ? c.total / book.out : null]),
    empty: "Nenhum gasto neste mês.",
  });

  addTable(wb, {
    name: "Patrocínios",
    title: "Patrocínios recebidos",
    subtitle: period,
    columns: [
      { header: "Data", type: "date" },
      { header: "Patrocinador" },
      { header: "Detalhe" },
      { header: "Forma", type: "center" },
      { header: "Valor", type: "money", total: "sum" },
      { header: "Comprovante", type: "center" },
    ],
    rows: book.entries.filter((e) => e.kind === "patrocinio").map((e) => [xDate(e.date), e.who, e.detail, e.method ? methodLabel(e.method) : null, e.amount, e.receipt_path ? `nº ${e.n}` : "falta"]),
    tone: (i, v) => (i === 5 && v === "falta" ? "warn" : null),
    empty: "Nenhum patrocínio recebido neste mês.",
  });

  addTable(wb, {
    name: "Outras entradas",
    title: "Outras entradas",
    subtitle: period,
    columns: [
      { header: "Data", type: "date" },
      { header: "De onde veio" },
      { header: "Quem pagou" },
      { header: "Tipo", type: "center" },
      { header: "Forma", type: "center" },
      { header: "Valor", type: "money", total: "sum" },
      { header: "Comprovante", type: "center" },
      { header: "Observação" },
    ],
    rows: [...(incomes ?? [])].sort((a, b) => a.received_on.localeCompare(b.received_on)).map((e) => [
      xDate(e.received_on), e.description, e.source, incomeCategoryLabel(e.category), e.payment_method ? methodLabel(e.payment_method) : null, e.amount, e.receipt_path ? "sim" : "falta", e.notes,
    ]),
    tone: (i, v) => (i === 6 && v === "falta" ? "warn" : null),
    empty: "Nenhuma outra entrada neste mês.",
  });

  return new NextResponse(await workbookBuffer(wb), {
    headers: {
      "Content-Type": XLSX_TYPE,
      "Content-Disposition": `attachment; filename="titans_prestacao_${yyyyMm}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
