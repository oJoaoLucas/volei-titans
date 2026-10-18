import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";
import { getAthlete, listCoaches } from "@/lib/data/athletes";
import { listEvaluations } from "@/lib/data/ficha";
import { POSITIONS, type Position } from "@/lib/ficha/fundamentos";
import { EvaluationForm } from "@/components/ficha/EvaluationForm";
import { formatDate, todayInSaoPaulo } from "@/lib/utils/format";

export default async function EditarAvaliacaoPage({ params }: { params: Promise<{ id: string; avaliacaoId: string }> }) {
  const { id, avaliacaoId } = await params;
  const [athlete, coaches, evaluations] = await Promise.all([getAthlete(id), listCoaches(), listEvaluations(id)]);
  const index = evaluations.findIndex((e) => e.id === avaliacaoId);
  if (!athlete || index === -1) notFound();

  const evaluation = evaluations[index];
  // a de referência é a avaliação logo antes desta (a lista vem da mais nova para a mais antiga)
  const before = evaluations[index + 1] ?? null;
  const position = evaluation.position && (POSITIONS as readonly string[]).includes(evaluation.position) ? (evaluation.position as Position) : null;
  // avaliador que saiu da Comissão Técnica continua aparecendo nesta avaliação
  const coachList =
    evaluation.evaluator_athlete_id && !coaches.some((c) => c.id === evaluation.evaluator_athlete_id)
      ? [...coaches, { id: evaluation.evaluator_athlete_id, full_name: evaluation.evaluator_name ?? "Avaliador anterior" }]
      : coaches;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <Link href={`/admin/atletas/${id}/ficha`} className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Voltar pra ficha
      </Link>
      <div>
        <h1 className="text-4xl md:text-5xl">Editar avaliação</h1>
        <p className="text-muted-foreground">
          {athlete.full_name}, {formatDate(evaluation.evaluated_on)}
        </p>
      </div>
      <EvaluationForm
        athleteId={id}
        evaluationId={evaluation.id}
        coaches={coachList}
        today={todayInSaoPaulo()}
        initial={{
          evaluated_on: evaluation.evaluated_on,
          evaluator_athlete_id: evaluation.evaluator_athlete_id,
          position,
          notes: evaluation.notes ?? "",
          scores: evaluation.scores,
        }}
        reference={before ? { date: formatDate(before.evaluated_on), scores: before.scores } : null}
      />
    </div>
  );
}
