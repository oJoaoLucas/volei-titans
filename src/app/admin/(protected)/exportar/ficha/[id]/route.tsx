import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { requireSession } from "@/lib/auth/session";
import { getAthlete } from "@/lib/data/athletes";
import { getFichaStatus } from "@/lib/data/ficha-completa";
import { downloadSignature } from "@/lib/storage/documents";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AthleteFichaPdf, type FichaConsent } from "@/lib/export/pdf/AthleteFichaPdf";
import { formatDate, todayInSaoPaulo } from "@/lib/utils/format";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireSession();
  const { id } = await params;

  const athlete = await getAthlete(id);
  if (!athlete) {
    return NextResponse.json({ error: "Atleta não encontrado." }, { status: 404 });
  }

  const today = todayInSaoPaulo();
  const { screening } = await getFichaStatus(athlete, today);

  // último aceite de cada termo, com o hash do texto (a assinatura eletrônica)
  const { data: consentRows, error: consentErr } = await supabaseAdmin
    .from("consents")
    .select("kind, accepted, terms_version, accepted_by_name, relationship, created_at, text_hash")
    .eq("athlete_id", athlete.id)
    .order("created_at", { ascending: false });
  if (consentErr) throw new Error(consentErr.message);
  const latest = new Map<string, FichaConsent>();
  for (const c of (consentRows ?? []) as FichaConsent[]) if (!latest.has(c.kind)) latest.set(c.kind, c);
  const consents = [...latest.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));

  const signature = screening?.signature_path ? await downloadSignature(screening.signature_path) : null;

  const buffer = await renderToBuffer(
    <AthleteFichaPdf athlete={athlete} generatedAt={formatDate(today)} screening={screening} consents={consents} signature={signature} />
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
