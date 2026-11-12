import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { requireSession } from "@/lib/auth/session";
import { ALL } from "@/lib/auth/roles";
import { listAthletes } from "@/lib/data/athletes";
import { buildCsv } from "@/lib/export/csv";
import { buildExcelBuffer } from "@/lib/export/excel";
import { AthleteListPdf } from "@/lib/export/pdf/AthleteListPdf";
import { formatDate, todayInSaoPaulo, categoryNames } from "@/lib/utils/format";
import type { AthleteStatus } from "@/lib/types";

const STATUS_LABEL: Record<string, string> = {
  pendente: "Pendente",
  ativo: "Ativo",
  inativo: "Inativo",
  recusado: "Recusado",
};

export async function GET(request: NextRequest) {
  await requireSession(ALL);

  const searchParams = request.nextUrl.searchParams;
  const format = searchParams.get("format") ?? "csv";
  const status = (searchParams.get("status") as AthleteStatus | null) ?? undefined;
  const categoryId = searchParams.get("categoria") ?? undefined;
  const search = searchParams.get("q") ?? undefined;

  const athletes = await listAthletes({ status, categoryId, search });
  const filterLabel = status ? `Status: ${STATUS_LABEL[status]}` : "Todos os status";
  const filename = `titans_atletas_${todayInSaoPaulo().slice(0, 7)}`;

  const headers = ["Nome", "Telefone", "Categoria", "Uniforme", "Status", "Inscrito em"];
  const rows = athletes.map((a) => [
    a.full_name,
    a.phone,
    categoryNames(a.categories),
    a.uniform_size ?? "",
    STATUS_LABEL[a.status],
    formatDate(a.created_at),
  ]);

  if (format === "xlsx") {
    const buffer = await buildExcelBuffer({ sheetName: "Atletas", headers, rows });
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}.xlsx"`,
      },
    });
  }

  if (format === "pdf") {
    const buffer = await renderToBuffer(
      <AthleteListPdf athletes={athletes} filterLabel={filterLabel} generatedAt={formatDate(todayInSaoPaulo())} />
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
