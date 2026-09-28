"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { getOrCreateTraining } from "@/lib/data/trainings";
import { logAction } from "@/lib/data/audit";

/** Abre a chamada da data + turma (cria se ainda não existir) e vai pra tela da chamada. */
export async function startChamadaAction(date: string, categoryId: string) {
  const session = await requireSession();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Data inválida.");

  const training = await getOrCreateTraining(date, categoryId);
  await logAction({
    actorName: session.actorName,
    action: "abrir_chamada",
    entity: "trainings",
    entityId: training.id,
  });
  revalidatePath("/admin/chamada");
  redirect(`/admin/chamada/${training.id}`);
}
