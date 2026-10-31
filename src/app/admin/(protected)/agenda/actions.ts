"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { logAction } from "@/lib/data/audit";
import { createEvent, deleteEvent, updateEvent } from "@/lib/data/events";
import { eventSchema, type EventInput } from "@/lib/validation/event";

type Result = { ok: boolean; error?: string };

function parse(input: EventInput) {
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os campos." } as const;
  const { title, event_date, event_time, location, city, notes } = parsed.data;
  return {
    fields: {
      title,
      event_date,
      event_time: event_time ? event_time : null,
      location,
      city,
      notes: notes ? notes : null,
    },
  } as const;
}

export async function createEventAction(input: EventInput): Promise<Result> {
  const session = await requireSession();
  const parsed = parse(input);
  if ("error" in parsed) return { ok: false, error: parsed.error };

  const event = await createEvent({ ...parsed.fields, created_by: session.actorName });
  await logAction({ actorName: session.actorName, action: "criar_evento", entity: "team_events", entityId: event.id });
  revalidatePath("/admin/agenda");
  // os próximos eventos também aparecem no quadro da equipe, no Início, e os antigos nos Relatórios
  revalidatePath("/admin");
  revalidatePath("/admin/relatorios");
  return { ok: true };
}

export async function updateEventAction(id: string, input: EventInput): Promise<Result> {
  const session = await requireSession();
  const parsed = parse(input);
  if ("error" in parsed) return { ok: false, error: parsed.error };

  await updateEvent(id, parsed.fields);
  await logAction({ actorName: session.actorName, action: "editar_evento", entity: "team_events", entityId: id });
  revalidatePath("/admin/agenda");
  // os próximos eventos também aparecem no quadro da equipe, no Início, e os antigos nos Relatórios
  revalidatePath("/admin");
  revalidatePath("/admin/relatorios");
  return { ok: true };
}

export async function deleteEventAction(id: string) {
  const session = await requireSession();
  await deleteEvent(id);
  await logAction({ actorName: session.actorName, action: "remover_evento", entity: "team_events", entityId: id });
  revalidatePath("/admin/agenda");
  // os próximos eventos também aparecem no quadro da equipe, no Início, e os antigos nos Relatórios
  revalidatePath("/admin");
  revalidatePath("/admin/relatorios");
}
