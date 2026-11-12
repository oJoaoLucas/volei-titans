import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { requireSession } from "@/lib/auth/session";
import { MONEY } from "@/lib/auth/roles";
import { listFeesForMonth } from "@/lib/data/fees";
import { buildCsv } from "@/lib/export/csv";
import { buildExcelBuffer } from "@/lib/export/excel";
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
  const filterLabel = yyyyMm;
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
    const buffer = await buildExcelBuffer({
      sheetName: "Mensalidades",
      headers,
      rows,
      formats: ["text", "currency", "text", "text", "text", "text"],
    });
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}.xlsx"`,
      },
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
