"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { logAction } from "@/lib/data/audit";
import { createNotice, deleteNotice } from "@/lib/data/notices";
import { noticeSchema, type NoticeInput } from "@/lib/validation/notice";
import { nowTimeInSaoPaulo, todayInSaoPaulo } from "@/lib/utils/format";

export async function createNoticeAction(input: NoticeInput): Promise<{ ok: boolean; error?: string }> {
  const session = await requireSession();
  const parsed = noticeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };

  const { kind, title, body, event_date, event_time } = parsed.data;
  // não faz sentido avisar algo que já passou: sumiria na hora
  if (event_date) {
    const today = todayInSaoPaulo();
    if (event_date < today || (event_date === today && event_time && event_time < nowTimeInSaoPaulo())) {
      return { ok: false, error: "Essa data e hora já passaram. Escolha uma data futura." };
    }
  }

  const notice = await createNotice({
    kind,
    title,
    body: body ? body : null,
    event_date: event_date ? event_date : null,
    event_time: event_time ? event_time : null,
    created_by: session.actorName,
  });
  await logAction({ actorName: session.actorName, action: `criar_${kind}`, entity: "team_notices", entityId: notice.id });
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteNoticeAction(id: string) {
  const session = await requireSession();
  await deleteNotice(id);
  await logAction({ actorName: session.actorName, action: "remover_aviso", entity: "team_notices", entityId: id });
  revalidatePath("/admin");
}
