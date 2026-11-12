import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { requireSession } from "@/lib/auth/session";
import { listBirthdaysInMonth } from "@/lib/data/athletes";
import { buildCsv } from "@/lib/export/csv";
import { addTable, newWorkbook, workbookBuffer, XLSX_TYPE } from "@/lib/export/xlsx";
import { BirthdaysPdf } from "@/lib/export/pdf/BirthdaysPdf";
import { formatDate, todayInSaoPaulo, MONTH_NAMES, categoryNames } from "@/lib/utils/format";

export async function GET(request: NextRequest) {
  await requireSession();

  const searchParams = request.nextUrl.searchParams;
  const format = searchParams.get("format") ?? "csv";
  const monthParam = searchParams.get("mes");
  const month = monthParam ? Number(monthParam) : Number(todayInSaoPaulo().slice(5, 7));

  const athletes = (await listBirthdaysInMonth(month)).sort((a, b) =>
    a.birth_date.slice(5, 10).localeCompare(b.birth_date.slice(5, 10))
  );
  const filterLabel = MONTH_NAMES[month - 1];
  const filename = `titans_aniversariantes_${todayInSaoPaulo().slice(0, 4)}-${String(month).padStart(2, "0")}`;

  const headers = ["Nome", "Data", "Telefone", "Categoria"];
  const rows = athletes.map((a) => [
    a.full_name,
    `${a.birth_date.slice(8, 10)}/${a.birth_date.slice(5, 7)}`,
    a.phone,
    categoryNames(a.categories),
  ]);

  if (format === "xlsx") {
    const year = Number(todayInSaoPaulo().slice(0, 4));
    const wb = newWorkbook();
    addTable(wb, {
      name: "Aniversariantes",
      title: `Aniversariantes de ${filterLabel}`,
      columns: [
        { header: "Dia", type: "center", width: 8 },
        { header: "Nome" },
        { header: "Faz (anos)", type: "int", width: 11 },
        { header: "Telefone" },
        { header: "Turma" },
      ],
      rows: athletes.map((a) => [
        `${a.birth_date.slice(8, 10)}/${a.birth_date.slice(5, 7)}`,
        a.full_name,
        year - Number(a.birth_date.slice(0, 4)),
        a.phone,
        categoryNames(a.categories),
      ]),
      empty: "Ninguém faz aniversário neste mês.",
    });
    return new NextResponse(await workbookBuffer(wb), {
      headers: { "Content-Type": XLSX_TYPE, "Content-Disposition": `attachment; filename="${filename}.xlsx"` },
    });
  }

  if (format === "pdf") {
    const buffer = await renderToBuffer(
      <BirthdaysPdf athletes={athletes} filterLabel={filterLabel} generatedAt={formatDate(todayInSaoPaulo())} />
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
