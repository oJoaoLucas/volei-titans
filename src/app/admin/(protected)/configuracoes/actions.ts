"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { MONEY } from "@/lib/auth/roles";
import { updateSettings } from "@/lib/data/settings";
import { logAction } from "@/lib/data/audit";
import { settingsSchema } from "@/lib/validation/misc";

export type SettingsFormState = { error: string | null; ok: boolean };

export async function updateSettingsAction(
  _prev: SettingsFormState,
  formData: FormData
): Promise<SettingsFormState> {
  const session = await requireSession(MONEY);

  const parsed = settingsSchema.safeParse({
    fee_amount: formData.get("fee_amount"),
    due_day: formData.get("due_day"),
    min_attendance_pct: formData.get("min_attendance_pct"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos.", ok: false };
  }

  await updateSettings(parsed.data);
  await logAction({ actorName: session.actorName, action: "editar_configuracoes", entity: "settings" });
  revalidatePath("/admin/configuracoes");
  return { error: null, ok: true };
}
