import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { requireSession } from "@/lib/auth/session";
import { getMonthlyAttendanceReport } from "@/lib/data/attendance-report";
import { getCategory } from "@/lib/data/categories";
import { buildCsv } from "@/lib/export/csv";
import { buildExcelBuffer } from "@/lib/export/excel";
import { AttendancePdf } from "@/lib/export/pdf/AttendancePdf";
import { formatDate, todayInSaoPaulo } from "@/lib/utils/format";

export async function GET(request: NextRequest) {
  await requireSession();

  const searchParams = request.nextUrl.searchParams;
  const format = searchParams.get("format") ?? "csv";
  const yyyyMm = searchParams.get("mes") ?? todayInSaoPaulo().slice(0, 7);
  const categoryId = searchParams.get("categoria") || null;

  const [{ trainings, rows }, category] = await Promise.all([
    getMonthlyAttendanceReport(yyyyMm, categoryId),
    categoryId ? getCategory(categoryId) : null,
  ]);

  const filterLabel = `${yyyyMm} · ${category?.name ?? "Todas as categorias"}`;
  const filename = `titans_presenca_${yyyyMm}`;

  const headers = ["Atleta", ...trainings.map((t) => formatDate(t.date)), "%"];
  const STATUS_LETTER: Record<string, string> = { presente: "P", faltou: "F", justificada: "J" };
  const rowsData = rows.map((row) => [
    row.athlete.full_name,
    ...trainings.map((t) => (row.cells[t.id] ? STATUS_LETTER[row.cells[t.id] as string] : "—")),
    row.pct !== null ? `${row.pct}%` : "—",
  ]);

  if (format === "xlsx") {
    const buffer = await buildExcelBuffer({ sheetName: "Presença", headers, rows: rowsData });
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}.xlsx"`,
      },
    });
  }

  if (format === "pdf") {
    const buffer = await renderToBuffer(
      <AttendancePdf
        trainings={trainings}
        rows={rows}
        filterLabel={filterLabel}
        generatedAt={formatDate(todayInSaoPaulo())}
      />
    );
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}.pdf"`,
      },
    });
  }

  const csv = buildCsv(headers, rowsData);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}.csv"`,
    },
  });
}
