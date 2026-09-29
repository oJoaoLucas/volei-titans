"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { logAction } from "@/lib/data/audit";
import { deleteTrialRequest, updateTrialRequest } from "@/lib/data/trials";
import { trialScheduleSchema, trialStatusSchema } from "@/lib/validation/trial";

function refresh() {
  revalidatePath("/admin/experimentais");
  revalidatePath("/admin");
}

/** Marca (ou remarca) a aula experimental: define a data e uma anotação opcional. */
export async function scheduleTrialAction(
  id: string,
  input: { date: string; note: string }
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireSession();
  const parsed = trialScheduleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira a data." };

  await updateTrialRequest(id, {
    status: "agendada",
    scheduled_date: parsed.data.date,
    admin_note: parsed.data.note ? parsed.data.note : null,
  });
  await logAction({ actorName: session.actorName, action: "agendar_experimental", entity: "trial_requests", entityId: id });
  refresh();
  return { ok: true };
}

export async function setTrialStatusAction(id: string, status: string) {
  const session = await requireSession();
  const parsed = trialStatusSchema.safeParse(status);
  if (!parsed.success) throw new Error("Situação inválida.");

  // reabrir o pedido (voltar para "novo") tira a data marcada
  await updateTrialRequest(id, parsed.data === "novo" ? { status: "novo", scheduled_date: null } : { status: parsed.data });
  await logAction({
    actorName: session.actorName,
    action: `experimental_${parsed.data}`,
    entity: "trial_requests",
    entityId: id,
  });
  refresh();
}

export async function deleteTrialAction(id: string) {
  const session = await requireSession();
  await deleteTrialRequest(id);
  await logAction({ actorName: session.actorName, action: "excluir_experimental", entity: "trial_requests", entityId: id });
  refresh();
}
