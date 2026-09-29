"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { approveAthlete, deleteAthlete, setAthleteStatus } from "@/lib/data/athletes";
import { logAction } from "@/lib/data/audit";

export async function approveAthleteAction(id: string) {
  const session = await requireSession();
  await approveAthlete(id);
  await logAction({ actorName: session.actorName, action: "aprovar_atleta", entity: "athletes", entityId: id });
  revalidatePath("/admin/atletas");
  revalidatePath(`/admin/atletas/${id}`);
  revalidatePath("/admin/inscricoes");
}

/** Recusar apaga a inscrição de vez (dados e foto), sem guardar nada da pessoa. */
export async function rejectAthleteAction(id: string) {
  const session = await requireSession();
  await deleteAthlete(id);
  await logAction({ actorName: session.actorName, action: "recusar_atleta", entity: "athletes", entityId: id });
  revalidatePath("/admin");
  revalidatePath("/admin/atletas");
  revalidatePath("/admin/inscricoes");
}

export async function setAthleteStatusAction(id: string, status: "ativo" | "inativo") {
  const session = await requireSession();
  await setAthleteStatus(id, status);
  await logAction({
    actorName: session.actorName,
    action: status === "ativo" ? "reativar_atleta" : "inativar_atleta",
    entity: "athletes",
    entityId: id,
  });
  revalidatePath("/admin/atletas");
  revalidatePath(`/admin/atletas/${id}`);
}

/** Exclusão definitiva: apaga o atleta e tudo que é dele. O histórico guarda só que houve exclusão, sem dados pessoais. */
export async function deleteAthleteAction(id: string) {
  const session = await requireSession();
  await deleteAthlete(id);
  await logAction({ actorName: session.actorName, action: "excluir_atleta", entity: "athletes", entityId: id });
  for (const path of ["/admin", "/admin/atletas", "/admin/inscricoes", "/admin/mensalidades", "/admin/chamada", "/admin/relatorios", "/admin/categorias"]) {
    revalidatePath(path);
  }
}
