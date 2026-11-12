import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { requireSession } from "@/lib/auth/session";
import { MONEY } from "@/lib/auth/roles";
import { categoryLabel, incomeCategoryLabel, listExpenses, listOtherIncomes, methodLabel } from "@/lib/data/finance";
import { todayInSaoPaulo } from "@/lib/utils/format";
import { KIND_LABEL, numberedCashBook, parseMonth } from "../ledger";

const MONEY_FMT = '"R$" #,##0.00';
const DATE_FMT = "dd/mm/yyyy";

/** Data AAAA-MM-DD (ou timestamp) vira data de verdade na planilha, sem deslocar por fuso. */
const toDate = (v: string | null | undefined) => {
  if (!v) return null;
  const [y, m, d] = v.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

type Col = { header: string; width: number; fmt?: string };

function addSheet(wb: ExcelJS.Workbook, name: string, cols: Col[], rows: (string | number | Date | null)[][]) {
  const sheet = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = cols.map((c) => ({ header: c.header, width: c.width, ...(c.fmt ? { style: { numFmt: c.fmt } } : {}) }));
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).alignment = { vertical: "middle" };
  for (const r of rows) sheet.addRow(r);
  return sheet;
}

export async function GET(request: NextRequest) {
  await requireSession(MONEY);
  const yyyyMm = parseMonth(request.nextUrl.searchParams.get("mes"));
  const today = todayInSaoPaulo();
  const [book, expenses, incomes] = await Promise.all([numberedCashBook(yyyyMm), listExpenses(yyyyMm), listOtherIncomes(yyyyMm)]);
  const noReceipt = book.entries.filter((e) => !e.receipt_path).length;

  const wb = new ExcelJS.Workbook();
  wb.creator = "Titans Araras";
  wb.created = new Date();

  const resumo = addSheet(wb, "Resumo", [{ header: "Item", width: 34 }, { header: "Valor", width: 20, fmt: MONEY_FMT }], [
    ["Mês", `${yyyyMm.slice(5, 7)}/${yyyyMm.slice(0, 4)}`],
    ["Saldo anterior", book.opening],
    ["Entradas: mensalidades", book.inFees],
    ["Entradas: patrocínios", book.inSponsors],
    ["Entradas: outras (rifa, evento, doação...)", book.inOther],
    ["Total de entradas", book.inFees + book.inSponsors + book.inOther],
    ["Saídas: gastos", book.out],
    ["Saldo final", book.closing],
    ["Lançamentos sem comprovante", noReceipt],
  ]);
  // "Mês" e a contagem não são dinheiro
  resumo.getCell("B2").numFmt = "@";
  resumo.getCell("B10").numFmt = "0";
  resumo.getCell("B2").alignment = { horizontal: "right" };
  for (const r of [7, 9]) resumo.getRow(r).font = { bold: true };

  addSheet(wb, "Livro caixa", [
    { header: "Nº", width: 6 }, { header: "Data", width: 13, fmt: DATE_FMT }, { header: "Tipo", width: 14 }, { header: "Quem", width: 30 },
    { header: "Detalhe", width: 42 }, { header: "Forma", width: 15 }, { header: "Entrada", width: 16, fmt: MONEY_FMT },
    { header: "Saída", width: 16, fmt: MONEY_FMT }, { header: "Saldo acumulado", width: 18, fmt: MONEY_FMT }, { header: "Comprovante nº", width: 16 },
  ], book.entries.map((e) => [
    e.n, toDate(e.date), KIND_LABEL[e.kind], e.who, e.detail, methodLabel(e.method),
    e.amount > 0 ? e.amount : null, e.amount < 0 ? -e.amount : null, e.balance, e.receipt_path ? e.n : "sem",
  ]));

  addSheet(wb, "Mensalidades", [
    { header: "Atleta", width: 32 }, { header: "Valor", width: 14, fmt: MONEY_FMT }, { header: "Vencimento", width: 14, fmt: DATE_FMT },
    { header: "Situação", width: 12 }, { header: "Pago em", width: 13, fmt: DATE_FMT }, { header: "Forma", width: 15 }, { header: "Tem comprovante", width: 18 },
  ], book.feesOfMonth.map((f) => [
    f.name, f.amount, toDate(f.due_date), f.status === "pago" ? "pago" : f.due_date < today ? "atrasado" : "pendente",
    toDate(f.paid_at), f.status === "pago" ? methodLabel(f.method) : null, f.receipt_path ? "sim" : "não",
  ]));

  addSheet(wb, "Gastos", [
    { header: "Data", width: 13, fmt: DATE_FMT }, { header: "O que", width: 36 }, { header: "Onde", width: 26 }, { header: "Categoria", width: 18 },
    { header: "Forma", width: 15 }, { header: "Valor", width: 14, fmt: MONEY_FMT }, { header: "Tem comprovante", width: 18 }, { header: "Observação", width: 36 },
  ], [...expenses].sort((a, b) => a.spent_on.localeCompare(b.spent_on)).map((e) => [
    toDate(e.spent_on), e.description, e.place, categoryLabel(e.category), methodLabel(e.payment_method), e.amount, e.receipt_path ? "sim" : "não", e.notes,
  ]));

  addSheet(wb, "Patrocínios", [
    { header: "Data", width: 13, fmt: DATE_FMT }, { header: "Patrocinador", width: 32 }, { header: "Detalhe", width: 36 },
    { header: "Forma", width: 15 }, { header: "Valor", width: 14, fmt: MONEY_FMT }, { header: "Comprovante nº", width: 16 },
  ], book.entries.filter((e) => e.kind === "patrocinio").map((e) => [toDate(e.date), e.who, e.detail, methodLabel(e.method), e.amount, e.receipt_path ? e.n : "sem"]));

  addSheet(wb, "Outras entradas", [
    { header: "Data", width: 13, fmt: DATE_FMT }, { header: "De onde veio", width: 36 }, { header: "Quem pagou", width: 26 }, { header: "Tipo", width: 18 },
    { header: "Forma", width: 15 }, { header: "Valor", width: 14, fmt: MONEY_FMT }, { header: "Tem comprovante", width: 18 }, { header: "Observação", width: 36 },
  ], [...(incomes ?? [])].sort((a, b) => a.received_on.localeCompare(b.received_on)).map((e) => [
    toDate(e.received_on), e.description, e.source, incomeCategoryLabel(e.category), methodLabel(e.payment_method), e.amount, e.receipt_path ? "sim" : "não", e.notes,
  ]));

  const buffer = await wb.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="titans_prestacao_${yyyyMm}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
