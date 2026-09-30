"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { deleteTraining, findTrainingConflict, getTraining, saveAttendance, setTrainingClosed, updateTraining } from "@/lib/data/trainings";
import { listCoaches } from "@/lib/data/athletes";
import { logAction } from "@/lib/data/audit";
import type { AttendanceStatus } from "@/lib/types";

/**
 * Salva as presenças. Com `close`, fecha a chamada (passa a valer nos relatórios); sem ele, ela continua
 * em andamento (ou fechada, se já estava) e dá para voltar depois.
 */
export async function saveAttendanceAction(
  trainingId: string,
  entries: { athlete_id: string; status: AttendanceStatus; reason: string | null }[],
  close = false
) {
  const session = await requireSession();
  await saveAttendance(trainingId, entries);
  if (close) await setTrainingClosed(trainingId, true);
  await logAction({
    actorName: session.actorName,
    action: close ? "fechar_chamada" : "salvar_chamada",
    entity: "trainings",
    entityId: trainingId,
  });
  revalidatePath(`/admin/chamada/${trainingId}`);
  revalidatePath("/admin/relatorios");
  revalidatePath("/admin");
}

/** Muda a data e/ou o técnico (opcional) de uma chamada. As presenças já marcadas continuam. */
export async function updateTrainingAction(
  id: string,
  input: { date: string; coachId: string | null }
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireSession();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || Number.isNaN(Date.parse(input.date))) {
    return { ok: false, error: "Escolha uma data válida." };
  }
  const training = await getTraining(id);
  if (!training) return { ok: false, error: "Essa chamada não existe mais." };

  if (await findTrainingConflict(input.date, training.category_id, id)) {
    return { ok: false, error: "Já existe uma chamada dessa turma nesse dia. Abra aquela ou escolha outra data." };
  }
  if (input.coachId) {
    const coaches = await listCoaches();
    if (!coaches.some((c) => c.id === input.coachId)) {
      return { ok: false, error: "Esse técnico não está mais na Comissão Técnica." };
    }
  }

  await updateTraining(id, { date: input.date, coach_athlete_id: input.coachId });
  await logAction({ actorName: session.actorName, action: "editar_chamada", entity: "trainings", entityId: id });
  revalidatePath(`/admin/chamada/${id}`);
  revalidatePath("/admin/chamada");
  revalidatePath("/admin/relatorios");
  revalidatePath("/admin");
  return { ok: true };
}

/** Exclui a chamada inteira, com as presenças que já tinham sido marcadas nela. */
export async function deleteTrainingAction(id: string) {
  const session = await requireSession();
  await deleteTraining(id);
  await logAction({ actorName: session.actorName, action: "excluir_chamada", entity: "trainings", entityId: id });
  revalidatePath("/admin/chamada");
  revalidatePath("/admin/relatorios");
  revalidatePath("/admin");
}

/** Reabre uma chamada fechada: ela volta a "em andamento" e deixa de contar nos relatórios até ser fechada de novo. */
export async function reopenTrainingAction(id: string) {
  const session = await requireSession();
  await setTrainingClosed(id, false);
  await logAction({ actorName: session.actorName, action: "reabrir_chamada", entity: "trainings", entityId: id });
  revalidatePath(`/admin/chamada/${id}`);
  revalidatePath("/admin/chamada");
  revalidatePath("/admin/relatorios");
  revalidatePath("/admin");
}

/**
 * Cancela a chamada (apaga com as presenças marcadas) e devolve o dia dela; quem chamou leva a pessoa de volta
 * ao calendário. Sem `redirect()` aqui: ele faz o botão de confirmação achar que deu erro. Também não revalida a
 * tela da própria chamada, que já não existe (daria 404 por um instante); as outras telas buscam dados novos ao abrir.
 */
export async function cancelTrainingAction(id: string): Promise<{ date: string | null }> {
  const session = await requireSession();
  const training = await getTraining(id);
  await deleteTraining(id);
  await logAction({ actorName: session.actorName, action: "cancelar_chamada", entity: "trainings", entityId: id });
  return { date: training?.date ?? null };
}
