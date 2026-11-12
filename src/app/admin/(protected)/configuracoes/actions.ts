"use server";

import { revalidatePath } from "next/cache";
import { requireSession, revokeSessions } from "@/lib/auth/session";
import { ADMIN_ONLY, MONEY, ROLES, isRole, type Role } from "@/lib/auth/roles";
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

/** Senha vazou: desconecta todos os aparelhos que entraram com esse usuário (ou com todos). Só o admin. */
export async function revokeSessionsAction(target: Role | "todos"): Promise<void> {
  const session = await requireSession(ADMIN_ONLY);
  const roles = target === "todos" ? ROLES : isRole(target) ? [target] : [];
  if (roles.length === 0) throw new Error("Usuário inválido.");
  const ok = await revokeSessions(roles, session);
  if (!ok) throw new Error("Falta rodar a atualização 0028 do banco.");
  await logAction({ actorName: session.actorName, action: "desconectar_aparelhos", entity: "sessao", entityId: roles.join(",") });
  revalidatePath("/admin/configuracoes");
}
