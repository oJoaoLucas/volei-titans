"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { approveAthlete, rejectAthlete, setAthleteStatus } from "@/lib/data/athletes";
import { logAction } from "@/lib/data/audit";

export async function approveAthleteAction(id: string) {
  const session = await requireSession();
  await approveAthlete(id);
  await logAction({ actorName: session.actorName, action: "aprovar_atleta", entity: "athletes", entityId: id });
  revalidatePath("/admin/atletas");
  revalidatePath(`/admin/atletas/${id}`);
  revalidatePath("/admin/inscricoes");
}

export async function rejectAthleteAction(id: string, reason: string | null) {
  const session = await requireSession();
  await rejectAthlete(id, reason);
  await logAction({ actorName: session.actorName, action: "recusar_atleta", entity: "athletes", entityId: id });
  revalidatePath("/admin/atletas");
  revalidatePath(`/admin/atletas/${id}`);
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
