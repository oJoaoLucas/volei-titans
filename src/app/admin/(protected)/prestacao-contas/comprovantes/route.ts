import { NextRequest, NextResponse } from "next/server";
import JSZip from "jszip";
import { requireSession } from "@/lib/auth/session";
import { MONEY } from "@/lib/auth/roles";
import { downloadFinanceFile } from "@/lib/storage/finance";
import { formatCurrency, formatDate } from "@/lib/utils/format";
import { fileExt, numberedCashBook, parseMonth, slug } from "../ledger";

const text = (body: string, status: number) => new NextResponse(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

export async function GET(request: NextRequest) {
  await requireSession(MONEY);
  const yyyyMm = parseMonth(request.nextUrl.searchParams.get("mes"));
  const book = await numberedCashBook(yyyyMm);
  const withFile = book.entries.filter((e) => e.receipt_path);
  if (withFile.length === 0) return text("Não há comprovantes anexados neste mês. Anexe os comprovantes nos gastos e nas mensalidades e tente de novo.", 404);

  // baixa em pequenos grupos para não sobrecarregar o armazenamento
  const files = new Map<number, ArrayBuffer>();
  for (let i = 0; i < withFile.length; i += 5) {
    await Promise.all(withFile.slice(i, i + 5).map(async (e) => {
      const bytes = await downloadFinanceFile(e.receipt_path!);
      if (bytes) files.set(e.n, bytes);
    }));
  }
  if (files.size === 0) return text("Não foi possível baixar os comprovantes agora. Tente de novo em instantes.", 500);

  const zip = new JSZip();
  const lines: string[] = [`Comprovantes de ${yyyyMm.slice(5, 7)}/${yyyyMm.slice(0, 4)} - Titans Araras`, "O número do arquivo é o Nº do lançamento no livro caixa.", ""];
  const missing: string[] = [];
  for (const e of withFile) {
    const bytes = files.get(e.n);
    const line = `Nº ${e.n} | ${formatDate(e.date)} | ${e.who} | ${formatCurrency(Math.abs(e.amount))}`;
    if (!bytes) {
      missing.push(`${line} (arquivo não pôde ser baixado)`);
      continue;
    }
    const name = `${String(e.n).padStart(3, "0")}_${e.kind}_${slug(e.who)}_${e.date}.${fileExt(e.receipt_path!)}`;
    zip.file(name, bytes);
    lines.push(`${line} | ${name}`);
  }
  if (missing.length) lines.push("", "Não baixados:", ...missing);
  const without = book.entries.filter((e) => !e.receipt_path);
  if (without.length) {
    lines.push("", "Lançamentos sem comprovante:");
    for (const e of without) lines.push(`Nº ${e.n} | ${formatDate(e.date)} | ${e.who} | ${formatCurrency(Math.abs(e.amount))}`);
  }
  zip.file("LEIA-ME.txt", lines.join("\r\n"));

  const out = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  return new NextResponse(new Uint8Array(out), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="titans_comprovantes_${yyyyMm}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
