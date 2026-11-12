import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { requireSession } from "@/lib/auth/session";
import { getAthlete } from "@/lib/data/athletes";
import { getAssessment, listAthleteAssessments } from "@/lib/data/avaliacoes";
import { AssessmentPdf } from "@/lib/export/pdf/AssessmentPdf";
import { attendanceBetween } from "@/lib/data/athlete-area";
import { formatDate, todayInSaoPaulo } from "@/lib/utils/format";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireSession();
  const { id } = await params;

  const assessment = await getAssessment(id);
  if (!assessment) return NextResponse.json({ error: "Avaliação não encontrada." }, { status: 404 });
  const athlete = await getAthlete(assessment.athlete_id);
  if (!athlete) return NextResponse.json({ error: "Atleta não encontrado." }, { status: 404 });

  // fechadas até esta avaliação (da mais nova para a mais antiga); a atual entra mesmo se ainda for rascunho
  const closed = await listAthleteAssessments(athlete.id, { onlyClosed: true });
  const upToNow = [assessment, ...closed.filter((h) => h.number < assessment.number)];
  const columns = upToNow.slice(0, 4).reverse();
  const previous = upToNow[1] ?? null;
  // frequência: desde a avaliação anterior, ou os 90 dias antes da 1ª
  const sinceDate = new Date(`${assessment.assessed_on}T12:00:00Z`);
  sinceDate.setUTCDate(sinceDate.getUTCDate() - 90);
  const since = previous?.assessed_on ?? sinceDate.toISOString().slice(0, 10);
  const frequency = { since, until: assessment.assessed_on, ...(await attendanceBetween(athlete.id, since, assessment.assessed_on)) };

  const buffer = await renderToBuffer(
    <AssessmentPdf
      athleteName={athlete.full_name}
      assessment={assessment}
      columns={columns}
      previous={previous}
      generatedAt={formatDate(todayInSaoPaulo())}
      frequency={frequency}
    />
  );

  const slug = athlete.full_name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-");

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="titans_avaliacao_${slug}_${assessment.number}.pdf"`,
    },
  });
}
