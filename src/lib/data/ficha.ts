import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { listActiveAthletesByCategory } from "@/lib/data/athletes";
import { byNewest, type Evaluation, type Scores } from "@/lib/ficha/calculo";
import type { Athlete } from "@/lib/types";
import type { EvaluationValues, MeasurementValues } from "@/lib/validation/ficha";
import { INPUT_FIELDS, type Measurement } from "@/lib/ficha/medidas";
import { todayInSaoPaulo } from "@/lib/utils/format";

/** Janela da visão do time: vale a última avaliação de cada atleta feita nesses dias. */
export const TEAM_WINDOW_DAYS = 90;

const EVALUATION_SELECT = "*, athlete_evaluation_scores(criterion_key, score)";

type EvaluationRow = Omit<Evaluation, "scores"> & {
  athlete_evaluation_scores: { criterion_key: string; score: number }[] | null;
};

function toEvaluation(row: EvaluationRow): Evaluation {
  const { athlete_evaluation_scores, ...rest } = row;
  const scores: Scores = {};
  for (const s of athlete_evaluation_scores ?? []) scores[s.criterion_key] = s.score;
  return { ...rest, scores };
}

/** Todas as avaliações de um atleta, da mais nova para a mais antiga. */
export async function listEvaluations(athleteId: string): Promise<Evaluation[]> {
  const { data, error } = await supabaseAdmin
    .from("athlete_evaluations")
    .select(EVALUATION_SELECT)
    .eq("athlete_id", athleteId);
  if (error) throw new Error(error.message);
  return (data as unknown as EvaluationRow[]).map(toEvaluation).sort(byNewest);
}

export async function getEvaluation(athleteId: string, id: string): Promise<Evaluation | null> {
  const { data, error } = await supabaseAdmin
    .from("athlete_evaluations")
    .select(EVALUATION_SELECT)
    .eq("id", id)
    .eq("athlete_id", athleteId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toEvaluation(data as unknown as EvaluationRow) : null;
}

/** Grava avaliação e notas numa transação só (função save_athlete_evaluation, migration 0014). */
export async function saveEvaluation(params: {
  id: string | null;
  athleteId: string;
  evaluatorName: string | null;
  values: EvaluationValues;
}): Promise<string> {
  const { data, error } = await supabaseAdmin.rpc("save_athlete_evaluation", {
    p_id: params.id,
    p_athlete_id: params.athleteId,
    p_evaluated_on: params.values.evaluated_on,
    p_evaluator_athlete_id: params.values.evaluator_athlete_id,
    p_evaluator_name: params.evaluatorName,
    p_position: params.values.position,
    p_notes: params.values.notes,
    p_scores: params.values.scores,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function deleteEvaluation(athleteId: string, id: string) {
  const { error } = await supabaseAdmin.from("athlete_evaluations").delete().eq("id", id).eq("athlete_id", athleteId);
  if (error) throw new Error(error.message);
}

export type TeamEntry = { athlete: Athlete; evaluation: Evaluation | null };

/**
 * Para a visão do time: cada atleta ativo (da turma escolhida ou de todas) com a última avaliação
 * dos últimos TEAM_WINDOW_DAYS dias. Quem está só na Comissão Técnica fica de fora: é quem avalia, não quem joga.
 */
export async function listTeamLatest(params: { categoryId: string | null }): Promise<TeamEntry[]> {
  const since = new Date(`${todayInSaoPaulo()}T12:00:00Z`);
  since.setUTCDate(since.getUTCDate() - TEAM_WINDOW_DAYS);

  const athletes = (await listActiveAthletesByCategory(params.categoryId)).filter(
    (a) => a.categories.length === 0 || a.categories.some((c) => !/comiss/i.test(c.name))
  );
  if (athletes.length === 0) return [];

  const { data, error } = await supabaseAdmin
    .from("athlete_evaluations")
    .select(EVALUATION_SELECT)
    .in(
      "athlete_id",
      athletes.map((a) => a.id)
    )
    .gte("evaluated_on", since.toISOString().slice(0, 10));
  if (error) throw new Error(error.message);

  const latest = new Map<string, Evaluation>();
  for (const e of (data as unknown as EvaluationRow[]).map(toEvaluation).sort(byNewest)) {
    if (!latest.has(e.athlete_id)) latest.set(e.athlete_id, e);
  }
  return athletes.map((athlete) => ({ athlete, evaluation: latest.get(athlete.id) ?? null }));
}

// ---------------------------------------------------------------------------------------------
// Medidas físicas (migration 0015). Peso e gordura são dado de saúde: só o painel lê.

function toMeasurement(row: Record<string, unknown>): Measurement {
  const m = { ...row } as Record<string, unknown>;
  // numeric do Postgres pode chegar como texto; as contas precisam de número
  for (const f of INPUT_FIELDS) m[f.key] = row[f.key] == null ? null : Number(row[f.key]);
  return m as Measurement;
}

function byNewestMeasurement(a: Measurement, b: Measurement) {
  return b.measured_on.localeCompare(a.measured_on) || b.created_at.localeCompare(a.created_at);
}

/** Medições de um atleta, da mais nova para a mais antiga. */
export async function listMeasurements(athleteId: string): Promise<Measurement[]> {
  const { data, error } = await supabaseAdmin.from("athlete_measurements").select("*").eq("athlete_id", athleteId);
  if (error) throw new Error(error.message);
  return data.map(toMeasurement).sort(byNewestMeasurement);
}

export async function saveMeasurement(params: { id: string | null; athleteId: string; values: MeasurementValues }): Promise<string> {
  const row = { ...params.values, athlete_id: params.athleteId };
  if (!params.id) {
    const { data, error } = await supabaseAdmin.from("athlete_measurements").insert(row).select("id").single();
    if (error) throw new Error(error.message);
    return data.id as string;
  }
  const { data, error } = await supabaseAdmin
    .from("athlete_measurements")
    .update({ ...row, updated_at: new Date().toISOString() })
    .eq("id", params.id)
    .eq("athlete_id", params.athleteId)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Medição não encontrada");
  return data.id as string;
}

export async function deleteMeasurement(athleteId: string, id: string) {
  const { error } = await supabaseAdmin.from("athlete_measurements").delete().eq("id", id).eq("athlete_id", athleteId);
  if (error) throw new Error(error.message);
}
