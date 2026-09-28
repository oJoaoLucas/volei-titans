"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { createTraining, updateTraining } from "@/lib/data/trainings";
import { logAction } from "@/lib/data/audit";
import { trainingSchema } from "@/lib/validation/misc";

export type TrainingFormState = { error: string | null; ok: boolean };

export async function createTrainingAction(
  _prev: TrainingFormState,
  formData: FormData
): Promise<TrainingFormState> {
  const session = await requireSession();

  const categoryIdRaw = formData.get("category_id");
  const parsed = trainingSchema.safeParse({
    date: formData.get("date"),
    category_id: categoryIdRaw === "todas" ? "" : categoryIdRaw,
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos.", ok: false };
  }

  const training = await createTraining(parsed.data);
  await logAction({
    actorName: session.actorName,
    action: "criar_treino",
    entity: "trainings",
    entityId: training.id,
  });
  revalidatePath("/admin/treinos");
  redirect(`/admin/treinos/${training.id}`);
}

export async function cancelTrainingAction(id: string) {
  const session = await requireSession();
  await updateTraining(id, { canceled: true });
  await logAction({ actorName: session.actorName, action: "cancelar_treino", entity: "trainings", entityId: id });
  revalidatePath("/admin/treinos");
}

export async function updateTrainingDetailsAction(
  id: string,
  input: { date: string; category_id: string | null; notes: string | null }
) {
  const session = await requireSession();
  await updateTraining(id, input);
  await logAction({ actorName: session.actorName, action: "editar_treino", entity: "trainings", entityId: id });
  revalidatePath("/admin/treinos");
  revalidatePath(`/admin/treinos/${id}`);
}
