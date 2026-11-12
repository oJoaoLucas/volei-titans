import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowSquareOut, CaretLeft, Eye, EyeSlash, FilePdf, PencilSimple, Trash } from "@phosphor-icons/react/dist/ssr";
import { getAthlete } from "@/lib/data/athletes";
import { listCategories } from "@/lib/data/categories";
import { getAssessment, listAthleteAssessments, listPhotos, teamIndicatorValues } from "@/lib/data/avaliacoes";
import { PhotoCompare, type PhotoSet } from "@/components/avaliacao/PhotoCompare";
import { listSubmitted } from "@/lib/data/anamnese";
import { ResultsView } from "@/components/avaliacao/ResultsView";
import { attendanceBetween } from "@/lib/data/athlete-area";
import { EvolutionCharts, SkillRadar } from "@/components/avaliacao/EvolutionCharts";
import { OpinionForm } from "@/components/avaliacao/OpinionForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { Panel } from "@/components/admin/Panel";
import { Button } from "@/components/ui/button";
import { SKILLS, compare, fmt, indicatorMeta } from "@/lib/avaliacao/protocolo";
import { formatDate, formatDateTime } from "@/lib/utils/format";
import { deleteAssessmentAction, releaseAssessmentAction, reopenAssessmentAction } from "../../actions";

export const metadata = { title: "Resultado da avaliação | Titans Araras" };

function plus90(date: string) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 90);
  return d.toISOString().slice(0, 10);
}


/** Período da frequência: desde a avaliação anterior, ou os 90 dias antes da 1ª. */
function frequencySince(assessedOn: string, previousOn: string | null | undefined) {
  if (previousOn) return previousOn;
  const d = new Date(`${assessedOn}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 90);
  return d.toISOString().slice(0, 10);
}

export default async function ResultadoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await getAssessment(id);
  if (!a) notFound();
  const athlete = await getAthlete(a.athlete_id);
  if (!athlete) notFound();
  const [history, anamneses, team, categories] = await Promise.all([
    listAthleteAssessments(athlete.id, { onlyClosed: true }),
    listSubmitted(athlete.id),
    teamIndicatorValues(),
    listCategories({ onlyActive: true }),
  ]);
  const previous = history.find((h) => h.number < a.number) ?? null;
  const since = frequencySince(a.assessed_on, previous?.assessed_on);
  const presence = await attendanceBetween(athlete.id, since, a.assessed_on);
  const frequency = { since, until: a.assessed_on, ...presence };
  const first = history.length ? history[history.length - 1] : null;
  const sexo = (anamneses[0]?.answers?.sexo as string | undefined) ?? null;
  const sameGroup = team.filter((t) => t.athleteId !== athlete.id && (!sexo || t.sexo === sexo)).map((t) => t.indicators);
  const self = anamneses[0]?.answers ?? null;
  const setsSource = [a, ...history.filter((h) => h.id !== a.id)];
  const photoRows = await listPhotos(setsSource.map((x) => x.id));
  // queda de desempenho (pedido do professor): só o que caiu mais que o erro do teste, para não alarmar à toa
  const drops = previous
    ? Object.keys(a.indicators)
      .map((k) => ({ k, c: compare(k, a.indicators[k], previous.indicators[k]) }))
      .filter((x) => x.c?.status === "piorou")
      .sort((x, y) => Math.abs(y.c!.pct ?? 0) - Math.abs(x.c!.pct ?? 0))
    : [];
  const photoSets: PhotoSet[] = setsSource.map((x) => ({
    id: x.id,
    label: `${x.number}ª · ${formatDate(x.assessed_on)}`,
    photos: Object.fromEntries(photoRows.filter((p) => p.assessment_id === x.id && p.url).map((p) => [p.kind, p.url!])),
  }));

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <Link href="/admin/avaliacoes" className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Avaliações
      </Link>
      <div>
        <h1 className="text-2xl">{athlete.full_name}</h1>
        <p className="text-sm text-muted-foreground">
          {a.number}ª avaliação · {formatDate(a.assessed_on)} · {a.status === "fechada" ? "fechada" : "em andamento"}
          {a.released_at ? ` · liberada em ${formatDateTime(a.released_at)}` : " · o atleta ainda não vê"}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {a.status === "fechada" && (
          <form action={releaseAssessmentAction.bind(null, a.id, !a.released_at)}>
            <Button type="submit" variant={a.released_at ? "outline" : "gold"}>
              {a.released_at ? <><EyeSlash className="size-5" /> Esconder do atleta</> : <><Eye className="size-5" /> Liberar para o atleta</>}
            </Button>
          </form>
        )}
        <form action={reopenAssessmentAction.bind(null, a.id)}>
          <Button type="submit" variant="outline"><PencilSimple className="size-5" /> {a.status === "fechada" ? "Reabrir no modo quadra" : "Voltar ao modo quadra"}</Button>
        </form>
        <Button asChild variant="outline">
          <a href={`/admin/avaliacoes/${a.id}/pdf`}><FilePdf className="size-5" /> PDF</a>
        </Button>
        {a.video_link && (
          <Button asChild variant="outline">
            <a href={a.video_link} target="_blank" rel="noopener noreferrer"><ArrowSquareOut className="size-5" /> Vídeos (Drive)</a>
          </Button>
        )}
      </div>

      {drops.length > 0 && (
        <section className="rounded-2xl border border-destructive/40 bg-destructive/5 px-4 py-3.5">
          <h2 className="text-xl text-destructive">Queda de desempenho</h2>
          <p className="text-xs text-muted-foreground">Caiu mais que o erro de medida do teste em relação à {previous!.number}ª avaliação. Vale conversar com o atleta.</p>
          <ul className="mt-1.5 flex flex-col gap-1 text-sm">
            {drops.map(({ k, c }) => (
              <li key={k} className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{indicatorMeta(k).name}</span>
                <span className="text-right">
                  {fmt(k, previous!.indicators[k])} → <strong>{fmt(k, a.indicators[k])}</strong>
                  {c!.pct != null && <span className={c!.pct !== null && Math.abs(c!.pct) >= 10 ? "ml-1 font-bold text-destructive" : "ml-1 text-muted-foreground"}>({c!.pct > 0 ? "+" : ""}{String(c!.pct).replace(".", ",")}%)</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ResultsView now={a.indicators} previous={previous?.indicators ?? null} first={first && first.id !== a.id ? first.indicators : null}
        team={sameGroup} goalsChecked={previous?.goals} frequency={frequency} />

      {self && (
        <Panel title="Como ele se vê × avaliação">
          <ul className="divide-y divide-border text-sm">
            {SKILLS.map((s) => {
              const own = self[`tec_${s.key}`] as number | undefined;
              const prof = a.indicators[`media_${s.key}`];
              if (own == null || prof == null) return null;
              // escalas diferentes: autoavaliação 1 a 5, professor 0 a 3 -> as duas em %
              const gap = Math.round(((own - 1) / 4) * 100 - (prof / 3) * 100);
              return (
                <li key={s.key} className="flex items-center justify-between gap-2 py-1.5">
                  <span className="font-semibold">{s.name}</span>
                  <span className="text-muted-foreground">
                    ele: {own}/5 · professor: {prof.toFixed(2).replace(".", ",")}/3
                    {Math.abs(gap) >= 35 && <strong className="ml-1.5 text-gold-text">{gap > 0 ? "se superestima" : "se subestima"}</strong>}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-1 text-xs text-muted-foreground">Diferença grande é assunto de conversa: quem se subestima precisa de confiança; quem se superestima, de feedback com vídeo.</p>
        </Panel>
      )}

      <Panel title="Evolução">
        <SkillRadar now={a.indicators} previous={previous?.indicators} />
        <div className="mt-3">
          <EvolutionCharts team={sameGroup}
            history={[...history.filter((h) => h.number < a.number).reverse(), a].map((h) => ({ label: `${h.number}ª`, indicators: h.indicators }))} />
        </div>
      </Panel>

      <Panel title="Fotos de evolução">
        <PhotoCompare sets={photoSets} />
      </Panel>

      <Panel title="Parecer e metas">
        <OpinionForm id={a.id} initial={a.opinion} goals={a.goals} nextDate={a.next_date ?? plus90(a.assessed_on)}
          categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
      </Panel>

      <ConfirmButton variant="ghost" className="self-start text-destructive" title="Apagar esta avaliação?"
        description="Some tudo: medidas, testes, notas e parecer. Não dá para desfazer." confirmLabel="Apagar" successMessage="Avaliação apagada."
        onConfirm={deleteAssessmentAction.bind(null, a.id)}>
        <Trash className="size-5" /> Apagar avaliação
      </ConfirmButton>
    </div>
  );
}
