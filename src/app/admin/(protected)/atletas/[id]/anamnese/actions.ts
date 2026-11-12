"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { logAction } from "@/lib/data/audit";
import { markReviewed } from "@/lib/data/anamnese";

export async function reviewAnamneseAction(athleteId: string, anamneseId: string, formData: FormData) {
  const session = await requireSession();
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 2000) || null;
  await markReviewed(anamneseId, session.actorName, notes);
  await logAction({ actorName: session.actorName, action: "revisou_anamnese", entity: "anamnesis_responses", entityId: anamneseId });
  revalidatePath(`/admin/atletas/${athleteId}/anamnese`);
  revalidatePath("/admin/saude");
}
