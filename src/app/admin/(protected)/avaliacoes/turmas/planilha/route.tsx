import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/session";
import { listCategories } from "@/lib/data/categories";
import { ALL_KEYS, loadTurmaOverview, MAIN_KEYS } from "@/lib/data/avaliacoes-turma";
import { indicatorMeta } from "@/lib/avaliacao/protocolo";
import { formatDate, todayInSaoPaulo } from "@/lib/utils/format";
import { addTable, newWorkbook, workbookBuffer, xDate, XLSX_TYPE } from "@/lib/export/xlsx";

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

  const wb = newWorkbook();
  addTable(wb, {
    name: "Avaliação por turma",
    title: `Avaliação 360 · ${turma.name}`,
    subtitle: `Última avaliação fechada de cada atleta até ${formatDate(today)}`,
    freezeFirstCol: true,
    columns: [
      { header: "Atleta" },
      { header: "Nº da avaliação", type: "int", width: 11 },
      { header: "Data", type: "date" },
      ...ALL_KEYS.map((k) => ({ header: header(k), type: (indicatorMeta(k).decimals > 0 ? "decimal" : "int") as "decimal" | "int", total: "avg" as const, width: 14 })),
      ...MAIN_KEYS.map((k) => ({ header: `Mudança: ${indicatorMeta(k).name}`, type: "center" as const, width: 22 })),
    ],
    rows: athletes.map((a) => {
      const ind = a.latest?.indicators ?? {};
      return [
        a.name,
        a.latest?.number ?? null,
        xDate(a.latest?.assessed_on),
        ...ALL_KEYS.map((k) => ind[k] ?? null),
        ...MAIN_KEYS.map((k) => {
          const c = a.changes[k];
          if (!c) return null;
          const diff = c.diff.toFixed(indicatorMeta(k).decimals).replace(".", ",");
          return `${c.diff > 0 ? "+" : ""}${diff} (${STATUS_LABEL[c.status]})`;
        }),
      ];
    }),
    totalLabel: "Média da turma",
    tone: (i, v) => {
      if (i < 3 + ALL_KEYS.length || typeof v !== "string") return null;
      return /Melhorou|melhora/.test(v) ? "ok" : /Piorou|piora/.test(v) ? "bad" : null;
    },
    empty: "Nenhum atleta com avaliação fechada nesta turma.",
  });

  const slug = turma.name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "_").toLowerCase();
  return new NextResponse(await workbookBuffer(wb), {
    headers: {
      "Content-Type": XLSX_TYPE,
      "Content-Disposition": `attachment; filename="titans_avaliacao_${slug}_${today}.xlsx"`,
    },
  });
}
