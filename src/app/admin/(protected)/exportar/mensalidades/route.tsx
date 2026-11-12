import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { requireSession } from "@/lib/auth/session";
import { MONEY } from "@/lib/auth/roles";
import { listFeesForMonth } from "@/lib/data/fees";
import { buildCsv } from "@/lib/export/csv";
import { addSummary, addTable, newWorkbook, workbookBuffer, xDate, XLSX_TYPE } from "@/lib/export/xlsx";
import { methodLabel } from "@/lib/finance-labels";
import { categoryNames, MONTH_NAMES } from "@/lib/utils/format";
import { FeesPdf } from "@/lib/export/pdf/FeesPdf";
import { formatCurrency, formatDate, todayInSaoPaulo } from "@/lib/utils/format";

const STATUS_LABEL: Record<string, string> = { pago: "Pago", pendente: "Pendente" };
const METHOD_LABEL: Record<string, string> = { pix: "Pix", dinheiro: "Dinheiro", cartao: "Cartão" };

export async function GET(request: NextRequest) {
  await requireSession(MONEY);

  const searchParams = request.nextUrl.searchParams;
  const format = searchParams.get("format") ?? "csv";
  const yyyyMm = searchParams.get("mes") ?? todayInSaoPaulo().slice(0, 7);

  const fees = await listFeesForMonth(yyyyMm);
  const filterLabel = `${MONTH_NAMES[Number(yyyyMm.slice(5, 7)) - 1]} de ${yyyyMm.slice(0, 4)}`;
  const filename = `titans_mensalidades_${yyyyMm}`;

  const headers = ["Atleta", "Valor", "Status", "Vencimento", "Pago em", "Forma"];
  const rows = fees.map((f) => [
    f.athletes?.full_name ?? "—",
    formatCurrency(f.amount),
    STATUS_LABEL[f.status],
    formatDate(f.due_date),
    f.paid_at ? formatDate(f.paid_at?.slice(0, 10)) : "—",
    f.payment_method ? METHOD_LABEL[f.payment_method] : "—",
  ]);

  if (format === "xlsx") {
    const today = todayInSaoPaulo();
    const situation = (f: (typeof fees)[number]) => (f.status === "pago" ? "Pago" : f.due_date < today ? "Atrasado" : "Pendente");
    const sum = (xs: typeof fees) => xs.reduce((a, f) => a + Number(f.amount), 0);
    const paid = fees.filter((f) => f.status === "pago");
    const late = fees.filter((f) => situation(f) === "Atrasado");
    const open = fees.filter((f) => situation(f) === "Pendente");
    const period = `${MONTH_NAMES[Number(yyyyMm.slice(5, 7)) - 1]} de ${yyyyMm.slice(0, 4)}`;

    const wb = newWorkbook();
    addSummary(wb, {
      title: "Mensalidades",
      subtitle: period,
      items: [
        { label: "Mensalidades lançadas", value: fees.length, type: "int" },
        { label: "Pagaram", value: paid.length, type: "int", tone: "ok" },
        { label: "Atrasadas", value: late.length, type: "int", tone: late.length ? "bad" : undefined },
        { label: "Ainda no prazo", value: open.length, type: "int" },
        { label: "Recebido", value: sum(paid), type: "money", tone: "ok" },
        { label: "Atrasado", value: sum(late), type: "money", tone: late.length ? "bad" : undefined },
        { label: "A receber no prazo", value: sum(open), type: "money" },
        { label: "Total previsto no mês", value: sum(fees), type: "money", strong: true },
        { label: "Adimplência", value: fees.length ? paid.length / fees.length : null, type: "percent" },
      ],
    });
    addTable(wb, {
      name: "Mensalidades",
      title: "Mensalidades",
      subtitle: period,
      columns: [
        { header: "Atleta" },
        { header: "Turma" },
        { header: "Valor", type: "money", total: "sum" },
        { header: "Vencimento", type: "date" },
        { header: "Situação", type: "center" },
        { header: "Pago em", type: "date" },
        { header: "Forma", type: "center" },
      ],
      rows: fees.map((f) => [
        f.athletes?.full_name ?? "Atleta",
        categoryNames(f.athletes?.categories),
        Number(f.amount),
        xDate(f.due_date),
        situation(f),
        xDate(f.paid_at),
        f.payment_method ? methodLabel(f.payment_method) : null,
      ]),
      totalLabel: `Total (${fees.length})`,
      tone: (i, v) => (i === 4 ? (v === "Pago" ? "ok" : v === "Atrasado" ? "bad" : "warn") : null),
      empty: "Nenhuma mensalidade lançada neste mês.",
    });
    return new NextResponse(await workbookBuffer(wb), {
      headers: { "Content-Type": XLSX_TYPE, "Content-Disposition": `attachment; filename="${filename}.xlsx"` },
    });
  }

  if (format === "pdf") {
    const buffer = await renderToBuffer(
      <FeesPdf fees={fees} filterLabel={filterLabel} generatedAt={formatDate(todayInSaoPaulo())} />
    );
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}.pdf"`,
      },
    });
  }

  const csv = buildCsv(headers, rows);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}.csv"`,
    },
  });
}
