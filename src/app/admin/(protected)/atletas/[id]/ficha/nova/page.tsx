import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";
import { getAthlete, listCoaches } from "@/lib/data/athletes";
import { listEvaluations } from "@/lib/data/ficha";
import { FUNDAMENTOS, POSITIONS, type Position } from "@/lib/ficha/fundamentos";
import type { Scores } from "@/lib/ficha/calculo";
import { EvaluationForm } from "@/components/ficha/EvaluationForm";
import { formatDate, todayInSaoPaulo } from "@/lib/utils/format";

const ACTIVE_KEYS = new Set(FUNDAMENTOS.flatMap((f) => f.criteria.filter((c) => !c.retired).map((c) => c.key)));

function asPosition(value: string | null | undefined): Position | null {
  return value && (POSITIONS as readonly string[]).includes(value) ? (value as Position) : null;
}

export default async function NovaAvaliacaoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [athlete, coaches, evaluations] = await Promise.all([getAthlete(id), listCoaches(), listEvaluations(id)]);
  if (!athlete) notFound();

  const last = evaluations[0] ?? null;
  // começa com as notas da última avaliação: a comissão só mexe no que mudou (critério aposentado não volta)
  const prefill: Scores = last ? Object.fromEntries(Object.entries(last.scores).filter(([k]) => ACTIVE_KEYS.has(k))) : {};
  const today = todayInSaoPaulo();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <Link href={`/admin/atletas/${id}/ficha`} className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Voltar pra ficha
      </Link>
      <div>
        <h1 className="text-4xl md:text-5xl">Nova avaliação</h1>
        <p className="text-muted-foreground">{athlete.full_name}</p>
      </div>
      <EvaluationForm
        athleteId={id}
        evaluationId={null}
        coaches={coaches}
        today={today}
        initial={{
          evaluated_on: today,
          evaluator_athlete_id: last?.evaluator_athlete_id && coaches.some((c) => c.id === last.evaluator_athlete_id) ? last.evaluator_athlete_id : null,
          position: asPosition(athlete.position) ?? asPosition(last?.position),
          notes: "",
          scores: prefill,
        }}
        reference={last ? { date: formatDate(last.evaluated_on), scores: last.scores } : null}
      />
    </div>
  );
}
