import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { requireSession } from "@/lib/auth/session";
import { getMonthlyAttendanceReport } from "@/lib/data/attendance-report";
import { getCategory } from "@/lib/data/categories";
import { buildCsv } from "@/lib/export/csv";
import { addSummary, addTable, newWorkbook, workbookBuffer, XLSX_TYPE } from "@/lib/export/xlsx";
import { getSettings } from "@/lib/data/settings";
import { categoryNames, MONTH_NAMES } from "@/lib/utils/format";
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

  const filterLabel = `${MONTH_NAMES[Number(yyyyMm.slice(5, 7)) - 1]} de ${yyyyMm.slice(0, 4)} · ${category?.name ?? "todas as turmas"}`;
  const filename = `titans_presenca_${yyyyMm}`;

  const headers = ["Atleta", ...trainings.map((t) => formatDate(t.date)), "%"];
  const STATUS_LETTER: Record<string, string> = { presente: "P", faltou: "F", justificada: "J" };
  const rowsData = rows.map((row) => [
    row.athlete.full_name,
    ...trainings.map((t) => (row.cells[t.id] ? STATUS_LETTER[row.cells[t.id] as string] : "—")),
    row.pct !== null ? `${row.pct}%` : "—",
  ]);

  if (format === "xlsx") {
    const { min_attendance_pct: min } = await getSettings();
    const period = `${MONTH_NAMES[Number(yyyyMm.slice(5, 7)) - 1]} de ${yyyyMm.slice(0, 4)} · ${category?.name ?? "todas as turmas"}`;
    const withPct = rows.filter((r) => r.pct !== null);
    const avg = withPct.length ? withPct.reduce((a, r) => a + (r.pct ?? 0), 0) / withPct.length / 100 : null;
    const below = withPct.filter((r) => (r.pct ?? 0) < min);
    const first = 2; // Atleta, Turma, depois as datas
    const dates = trainings.length;

    const wb = newWorkbook();
    addSummary(wb, {
      title: "Presença",
      subtitle: period,
      items: [
        { label: "Chamadas no período", value: dates, type: "int" },
        { label: "Atletas", value: rows.length, type: "int" },
        { label: "Presença média", value: avg, type: "percent", strong: true },
        { label: `Abaixo do mínimo (${min}%)`, value: below.length, type: "int", tone: below.length ? "bad" : "ok" },
      ],
      note: below.length ? `Abaixo do mínimo: ${below.map((r) => `${r.athlete.full_name} (${r.pct}%)`).join(", ")}.` : undefined,
    });
    addTable(wb, {
      name: "Presença",
      title: "Presença por chamada",
      subtitle: period,
      freezeFirstCol: true,
      columns: [
        { header: "Atleta" },
        { header: "Turma" },
        ...trainings.map((t) => ({ header: `${t.date.slice(8, 10)}/${t.date.slice(5, 7)}`, type: "center" as const, width: 7 })),
        { header: "Presenças", type: "int" as const, total: "sum" as const },
        { header: "Faltas", type: "int" as const, total: "sum" as const },
        { header: "Justif.", type: "int" as const, total: "sum" as const },
        { header: "Presença", type: "percent" as const, total: "avg" as const },
      ],
      rows: rows.map((row) => [
        row.athlete.full_name,
        categoryNames(row.athlete.categories),
        ...trainings.map((t) => (row.cells[t.id] ? STATUS_LETTER[row.cells[t.id] as string] : null)),
        row.presences,
        row.absences,
        row.justified,
        row.pct !== null ? row.pct / 100 : null,
      ]),
      totalLabel: "Total / média",
      tone: (i, v) => {
        if (i >= first && i < first + dates) return v === "P" ? "ok" : v === "F" ? "bad" : v === "J" ? "warn" : null;
        if (i === first + dates + 3 && typeof v === "number") return v * 100 < min ? "bad" : "ok";
        return null;
      },
      note: "P = presente · F = falta · J = falta justificada. Só contam as chamadas já fechadas.",
      empty: "Nenhuma chamada feita neste período.",
    });
    return new NextResponse(await workbookBuffer(wb), {
      headers: { "Content-Type": XLSX_TYPE, "Content-Disposition": `attachment; filename="${filename}.xlsx"` },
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
