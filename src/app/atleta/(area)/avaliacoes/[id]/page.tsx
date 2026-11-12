import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft, ChartLine, Star, Target, TrendUp } from "@phosphor-icons/react/dist/ssr";
import { requireAthleteSession } from "@/lib/auth/athlete-session";
import { listAthleteAssessments, listPhotos, teamIndicatorValues } from "@/lib/data/avaliacoes";
import { PhotoCompare, type PhotoSet } from "@/components/avaliacao/PhotoCompare";
import { listSubmitted } from "@/lib/data/anamnese";
import { ResultsView } from "@/components/avaliacao/ResultsView";
import { attendanceBetween } from "@/lib/data/athlete-area";
import { EvolutionCharts, GoalProgress, SkillRadar } from "@/components/avaliacao/EvolutionCharts";
import { LEVELS } from "@/lib/avaliacao/protocolo";
import { formatDate } from "@/lib/utils/format";

export const metadata = { title: "Minha avaliação" };

/** O atleta só vê avaliação que o professor liberou, e só a dele. */

/** Período da frequência: desde a avaliação anterior, ou os 90 dias antes da 1ª. */
function frequencySince(assessedOn: string, previousOn: string | null | undefined) {
  if (previousOn) return previousOn;
  const d = new Date(`${assessedOn}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 90);
  return d.toISOString().slice(0, 10);
}

export default async function MinhaAvaliacaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { athlete } = await requireAthleteSession();
  const released = await listAthleteAssessments(athlete.id, { onlyClosed: true, onlyReleased: true });
  const a = released.find((x) => x.id === id);
  if (!a) notFound();
  // anterior, primeira e metas só das liberadas: o que o professor não liberou não aparece nem na comparação
  const all = released;
  const [anamneses, team] = await Promise.all([
    listSubmitted(athlete.id),
    teamIndicatorValues(),
  ]);
  const previous = all.find((h) => h.number < a.number) ?? null;
  const since = frequencySince(a.assessed_on, previous?.assessed_on);
  const frequency = { since, until: a.assessed_on, ...(await attendanceBetween(athlete.id, since, a.assessed_on)) };
  const first = all.length ? all[all.length - 1] : null;
  const sexo = (anamneses[0]?.answers?.sexo as string | undefined) ?? null;
  const group = team.filter((t) => t.athleteId !== athlete.id && (!sexo || t.sexo === sexo)).map((t) => t.indicators);
  const o = a.opinion;
  // só fotos de avaliações liberadas para ele
  const photoRows = await listPhotos(released.map((x) => x.id));
  const photoSets: PhotoSet[] = released.map((x) => ({
    id: x.id,
    label: `${x.number}ª · ${formatDate(x.assessed_on)}`,
    photos: Object.fromEntries(photoRows.filter((p) => p.assessment_id === x.id && p.url).map((p) => [p.kind, p.url!])),
  }));
  const hasPhotos = photoSets.some((s) => Object.keys(s.photos).length > 0);
  // evolução só com o que o professor liberou, da mais antiga até esta
  const history = released.filter((x) => x.number <= a.number).reverse()
    .map((x) => ({ label: `${x.number}ª`, indicators: x.indicators }));

  return (
    <main className="flex flex-col gap-3">
      <Link href="/atleta" className="flex w-fit items-center gap-1 text-sm font-semibold text-muted-foreground">
        <CaretLeft className="size-4" weight="bold" /> Minha área
      </Link>
      <div className="pb-1">
        <h1 className="text-2xl">{a.number}ª avaliação</h1>
        <p className="text-sm text-muted-foreground">
          {formatDate(a.assessed_on)}{a.next_date ? ` · próxima em ${formatDate(a.next_date)}` : ""}
        </p>
      </div>

      {o && (o.level || o.strengths.length || o.improvements.length) && (
        <section className="rounded-2xl border border-gold/50 bg-gold/10 px-4 py-3.5">
          <h2 className="flex items-center gap-2 text-xl"><Star className="size-5 text-gold" weight="duotone" /> Parecer do professor</h2>
          {o.level && <p className="mt-1 text-sm">Nível: <strong>{LEVELS.find(([k]) => k === o.level)?.[1]}</strong></p>}
          {o.strengths.length > 0 && <p className="mt-1 text-sm"><strong>Pontos fortes:</strong> {o.strengths.join(", ")}</p>}
          {o.improvements.length > 0 && <p className="mt-1 text-sm"><strong>A desenvolver:</strong> {o.improvements.join(", ")}</p>}
          {o.recommendations && <p className="mt-1 text-sm text-muted-foreground">{o.recommendations}</p>}
        </section>
      )}

      {a.goals.length > 0 && (
        <section className="rounded-2xl border border-border bg-card px-4 py-3.5">
          <h2 className="flex items-center gap-2 text-xl"><Target className="size-5 text-gold" weight="duotone" /> Minhas metas</h2>
          <ul className="mt-1 flex flex-col gap-2 text-sm">
            {a.goals.map((g, i) => (
              <li key={g.id ?? i}>
                {g.description}
                <GoalProgress indicator={g.indicator} target={g.target} value={a.indicators[g.indicator]} />
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-muted-foreground">Na próxima avaliação a gente confere se você chegou lá.</p>
        </section>
      )}

      <section className="rounded-2xl border border-border bg-card px-4 py-3.5">
        <h2 className="mb-2 flex items-center gap-2 text-xl"><ChartLine className="size-5 text-gold" weight="duotone" /> Minha evolução</h2>
        <SkillRadar now={a.indicators} previous={previous?.indicators} />
        <div className="mt-3"><EvolutionCharts history={history} team={group} /></div>
      </section>

      {hasPhotos && (
        <section className="rounded-2xl border border-border bg-card px-4 py-3.5">
          <h2 className="mb-2 text-xl">Minhas fotos</h2>
          <PhotoCompare sets={photoSets} />
        </section>
      )}

      <h2 className="flex items-center gap-2 pt-1 text-xl"><TrendUp className="size-5 text-gold" weight="duotone" /> Meus resultados</h2>
      <ResultsView now={a.indicators} previous={previous?.indicators ?? null} first={first && first.id !== a.id ? first.indicators : null}
        team={group} goalsChecked={previous?.goals} frequency={frequency} />
    </main>
  );
}
