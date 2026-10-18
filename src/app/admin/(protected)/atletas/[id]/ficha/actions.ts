"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { listCoaches } from "@/lib/data/athletes";
import { logAction } from "@/lib/data/audit";
import { deleteEvaluation, deleteMeasurement, getEvaluation, saveEvaluation, saveMeasurement } from "@/lib/data/ficha";
import { evaluationSchema, measurementSchema, type EvaluationInput, type MeasurementInput } from "@/lib/validation/ficha";
import { todayInSaoPaulo } from "@/lib/utils/format";

export type SaveEvaluationResult = { ok: true; id: string } | { ok: false; error: string };

function revalidateFicha(athleteId: string) {
  revalidatePath(`/admin/atletas/${athleteId}`);
  revalidatePath(`/admin/atletas/${athleteId}/ficha`);
  revalidatePath("/admin/ficha");
}

/** Cria (id nulo) ou edita uma avaliação da ficha técnica. */
export async function saveEvaluationAction(
  athleteId: string,
  id: string | null,
  input: EvaluationInput
): Promise<SaveEvaluationResult> {
  const session = await requireSession();

  const parsed = evaluationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira as notas." };
  }
  if (parsed.data.evaluated_on > todayInSaoPaulo()) {
    return { ok: false, error: "A data da avaliação não pode ser no futuro." };
  }

  const existing = id ? await getEvaluation(athleteId, id) : null;
  if (id && !existing) return { ok: false, error: "Essa avaliação não existe mais. Recarregue a ficha." };

  // o nome do avaliador vem da lista da Comissão Técnica, nunca do navegador;
  // na edição, quem avaliou e já saiu da comissão continua valendo nessa avaliação
  let evaluatorName: string | null = null;
  if (existing && parsed.data.evaluator_athlete_id && parsed.data.evaluator_athlete_id === existing.evaluator_athlete_id) {
    evaluatorName = existing.evaluator_name;
  } else if (parsed.data.evaluator_athlete_id) {
    const coach = (await listCoaches()).find((c) => c.id === parsed.data.evaluator_athlete_id);
    if (!coach) return { ok: false, error: "Esse avaliador não está mais na Comissão Técnica." };
    evaluatorName = coach.full_name;
  }

  try {
    const savedId = await saveEvaluation({ id, athleteId, evaluatorName, values: parsed.data });
    await logAction({
      actorName: session.actorName,
      action: id ? "editar_avaliacao" : "criar_avaliacao",
      entity: "athlete_evaluations",
      entityId: savedId,
    });
    revalidateFicha(athleteId);
    return { ok: true, id: savedId };
  } catch (e) {
    console.error("[ficha] falha ao gravar avaliação:", e instanceof Error ? e.message : e);
    return { ok: false, error: "Não deu pra salvar agora. Confira a internet e tente de novo; as notas continuam aqui." };
  }
}

export async function deleteEvaluationAction(athleteId: string, id: string) {
  const session = await requireSession();
  await deleteEvaluation(athleteId, id);
  await logAction({ actorName: session.actorName, action: "excluir_avaliacao", entity: "athlete_evaluations", entityId: id });
  revalidateFicha(athleteId);
}

/** Cria (id nulo) ou edita uma medição física (peso, gordura, alcances). */
export async function saveMeasurementAction(
  athleteId: string,
  id: string | null,
  input: MeasurementInput
): Promise<SaveEvaluationResult> {
  const session = await requireSession();

  const parsed = measurementSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira as medidas." };
  }
  if (parsed.data.measured_on > todayInSaoPaulo()) {
    return { ok: false, error: "A data da medição não pode ser no futuro." };
  }

  try {
    const savedId = await saveMeasurement({ id, athleteId, values: parsed.data });
    await logAction({
      actorName: session.actorName,
      action: id ? "editar_medida" : "criar_medida",
      entity: "athlete_measurements",
      entityId: savedId,
    });
    revalidateFicha(athleteId);
    return { ok: true, id: savedId };
  } catch (e) {
    console.error("[ficha] falha ao gravar medidas:", e instanceof Error ? e.message : e);
    return { ok: false, error: "Não deu pra salvar agora. Confira a internet e tente de novo; os números continuam aqui." };
  }
}

export async function deleteMeasurementAction(athleteId: string, id: string) {
  const session = await requireSession();
  await deleteMeasurement(athleteId, id);
  await logAction({ actorName: session.actorName, action: "excluir_medida", entity: "athlete_measurements", entityId: id });
  revalidateFicha(athleteId);
}
