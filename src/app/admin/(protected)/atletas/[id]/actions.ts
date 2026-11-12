"use server";

import { supabaseAdmin } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { approveAthlete, deleteAthlete, setAthleteStatus, updateAssociationFields } from "@/lib/data/athletes";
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
  // mensalidade paga é dinheiro que entrou: apagar o atleta mudaria a prestação de contas dos meses passados
  const { count } = await supabaseAdmin.from("monthly_fees").select("id", { count: "exact", head: true }).eq("athlete_id", id).eq("status", "pago");
  if (count) throw new Error("Este atleta tem mensalidade paga. Inative em vez de excluir, para não mudar a prestação de contas.");
  await deleteAthlete(id);
  await logAction({ actorName: session.actorName, action: "excluir_atleta", entity: "athletes", entityId: id });
  for (const path of ["/admin", "/admin/atletas", "/admin/inscricoes", "/admin/mensalidades", "/admin/chamada", "/admin/relatorios", "/admin/categorias"]) {
    revalidatePath(path);
  }
}

/** Capitão e observações da comissão (uso da associação; o atleta não vê). */
export async function saveAssociationAction(id: string, formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const session = await requireSession();
  const isCaptain = formData.get("is_captain") === "on";
  const notes = String(formData.get("staff_notes") ?? "").trim().slice(0, 2000) || null;
  try {
    await updateAssociationFields(id, { is_captain: isCaptain, staff_notes: notes });
  } catch {
    return { ok: false, error: "Não deu pra salvar. Confira se a migration 0024 já rodou." };
  }
  await logAction({ actorName: session.actorName, action: "editar_uso_associacao", entity: "athletes", entityId: id });
  revalidatePath(`/admin/atletas/${id}`);
  return { ok: true };
}
