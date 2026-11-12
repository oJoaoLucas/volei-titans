import Link from "next/link";
import { EmergencyCall } from "@/components/admin/EmergencyCall";
import { notFound, redirect } from "next/navigation";
import { CaretLeft, CheckCircle } from "@phosphor-icons/react/dist/ssr";
import { getAthlete } from "@/lib/data/athletes";
import { getAssessment, listAthleteAssessments, listPhotos } from "@/lib/data/avaliacoes";
import { listSubmitted } from "@/lib/data/anamnese";
import { getFichaStatus, latestConsent } from "@/lib/data/ficha-completa";
import { computeAlerts } from "@/lib/anamnese/form";
import { AlertList } from "@/components/admin/AlertList";
import { CourtModeClient as CourtMode } from "@/components/avaliacao/CourtModeClient";
import { Button } from "@/components/ui/button";
import { formatDate, todayInSaoPaulo } from "@/lib/utils/format";
import { closeAssessmentAction } from "../actions";
import { getSession } from "@/lib/auth/session";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { EditLockGate } from "@/components/admin/EditLock";

export const metadata = { title: "Modo quadra | Titans Araras" };

export default async function ModoQuadraPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await getAssessment(id);
  if (!a) notFound();
  // fechada não se edita no modo quadra (o atleta pode já estar vendo): o resultado tem o "Reabrir"
  if (a.status === "fechada") redirect(`/admin/avaliacoes/${id}/resultado`);
  const athlete = await getAthlete(a.athlete_id);
  if (!athlete) notFound();
  const [ficha, anamneses, history, photoRows, photosAllowed] = await Promise.all([
    getFichaStatus(athlete, todayInSaoPaulo()),
    listSubmitted(athlete.id),
    listAthleteAssessments(athlete.id, { onlyClosed: true }),
    listPhotos([a.id]),
    latestConsent(athlete.id, "imagem_interna"),
  ]);
  const photos = Object.fromEntries(photoRows.filter((p) => p.url).map((p) => [p.kind, p.url!]));
  const screening = ficha.screening ? { ...ficha.screening, valid: ficha.valid } : null;
  const alerts = computeAlerts(anamneses[0]?.answers ?? null, screening);
  // sem atestado com triagem SIM, os testes físicos ficam travados (medidas continuam liberadas)
  const blocked = !!screening && screening.any_yes && screening.certificate_status === "pendente";
  const previous = history.find((h) => h.number < a.number) ?? null;
  const session = await getSession();

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link href="/admin/avaliacoes" className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Avaliações
      </Link>
      <div>
        <h1 className="text-2xl">{athlete.full_name}</h1>
        <p className="text-sm text-muted-foreground">
          {a.number}ª avaliação ({a.kind === "inicial" ? "linha de base" : "reavaliação"})
          {previous ? ` · anterior em ${formatDate(previous.assessed_on)}` : ""}
        </p>
        {athlete.emergency_phone && (
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">Emergência: <strong className="text-foreground">{athlete.emergency_name}</strong>
              {athlete.emergency_relationship ? ` (${athlete.emergency_relationship})` : ""}</span>
            <EmergencyCall phone={athlete.emergency_phone} />
          </p>
        )}
      </div>

      {alerts.length > 0 && (
        // recolhido para não empurrar os testes a cada etapa; abre sozinho se tiver alerta vermelho
        <details open={alerts.some((x) => x.level === "vermelho")} className="rounded-2xl border border-gold/50 bg-gold/10 px-3.5 py-2.5">
          <summary className="cursor-pointer text-sm font-bold text-gold-text">
            {alerts.length} {alerts.length === 1 ? "sinal de alerta" : "sinais de alerta"} deste atleta (tocar para ver)
          </summary>
          <div className="mt-2"><AlertList alerts={alerts} /></div>
        </details>
      )}

      <EditLockGate lockKey={`atleta:${athlete.id}`} who={session ? ROLE_LABEL[session.role] : "Alguém"}>
      <CourtMode id={a.id} initial={a.payload} updatedAt={a.updated_at} blocked={blocked} lastIndicators={previous?.indicators ?? null}
        photos={photos} photosAllowed={photosAllowed} />

      <form action={closeAssessmentAction.bind(null, a.id)} className="pt-2">
        <Button type="submit" variant="gold" size="lg" className="h-10 w-full">
          <CheckCircle className="size-5" weight="bold" /> Fechar e ver o resultado
        </Button>
        <p className="mt-1.5 text-center text-xs text-muted-foreground">Confira se está &quot;Salvo&quot; no topo antes de fechar.</p>
      </form>
      </EditLockGate>
    </div>
  );
}
