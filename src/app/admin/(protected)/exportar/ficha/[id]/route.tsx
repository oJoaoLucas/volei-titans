import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { requireSession } from "@/lib/auth/session";
import { getAthlete } from "@/lib/data/athletes";
import { AthleteFichaPdf } from "@/lib/export/pdf/AthleteFichaPdf";
import { formatDate, todayInSaoPaulo } from "@/lib/utils/format";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireSession();
  const { id } = await params;

  const athlete = await getAthlete(id);
  if (!athlete) {
    return NextResponse.json({ error: "Atleta não encontrado." }, { status: 404 });
  }

  const buffer = await renderToBuffer(
    <AthleteFichaPdf athlete={athlete} generatedAt={formatDate(todayInSaoPaulo())} />
  );

  const slug = athlete.full_name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-");

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="titans_ficha_${slug}.pdf"`,
    },
  });
}
