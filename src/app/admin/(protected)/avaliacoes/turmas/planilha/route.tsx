import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { requireSession } from "@/lib/auth/session";
import { listCategories } from "@/lib/data/categories";
import { ALL_KEYS, loadTurmaOverview, MAIN_KEYS } from "@/lib/data/avaliacoes-turma";
import { indicatorMeta } from "@/lib/avaliacao/protocolo";
import { todayInSaoPaulo } from "@/lib/utils/format";

const STATUS_LABEL: Record<string, string> = {
  melhorou: "Melhorou",
  piorou: "Piorou",
  mudou: "Mudou",
  sem_mudanca: "Sem mudança",
  tendencia_melhor: "Tendência de melhora",
  tendencia_pior: "Tendência de piora",
};

function header(key: string) {
  const m = indicatorMeta(key);
  return m.unit ? `${m.name} (${m.unit})` : m.name;
}

export async function GET(request: NextRequest) {
  await requireSession();
  const today = todayInSaoPaulo();
  const categories = await listCategories({ onlyActive: true });
  const id = request.nextUrl.searchParams.get("turma");
  const turma = categories.find((c) => c.id === id) ?? categories[0];
  if (!turma) return new NextResponse("Nenhuma turma", { status: 404 });

  const { athletes } = await loadTurmaOverview(turma.id, today);

  const heads = [
    "Atleta",
    "Nº da avaliação",
    "Data da última avaliação",
    ...ALL_KEYS.map(header),
    ...MAIN_KEYS.map((k) => `Mudança: ${indicatorMeta(k).name}`),
  ];

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Titans Araras";
  workbook.created = new Date();
  const sheet = workbook.addWorksheet("Avaliação por turma");
  sheet.addRow(heads);
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).alignment = { vertical: "middle", wrapText: true };

  for (const a of athletes) {
    const ind = a.latest?.indicators ?? {};
    sheet.addRow([
      a.name,
      a.latest?.number ?? null,
      a.latest?.assessed_on ? a.latest.assessed_on.split("-").reverse().join("/") : "",
      ...ALL_KEYS.map((k) => ind[k] ?? null),
      ...MAIN_KEYS.map((k) => {
        const c = a.changes[k];
        if (!c) return "";
        const meta = indicatorMeta(k);
        const diff = c.diff.toFixed(meta.decimals).replace(".", ",");
        return `${c.diff > 0 ? "+" : ""}${diff} (${STATUS_LABEL[c.status]})`;
      }),
    ]);
  }

  heads.forEach((h, i) => {
    const col = sheet.getColumn(i + 1);
    col.width = i === 0 ? 30 : Math.max(Math.min(h.length + 2, 28), 14);
  });
  sheet.views = [{ state: "frozen", xSplit: 1, ySplit: 1 }];

  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  const slug = turma.name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "_").toLowerCase();
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="titans_avaliacao_${slug}_${today}.xlsx"`,
    },
  });
}
