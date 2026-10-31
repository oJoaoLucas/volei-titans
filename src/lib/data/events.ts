import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { TeamEvent } from "@/lib/types";

type EventFields = Pick<TeamEvent, "title" | "event_date" | "event_time" | "location" | "city" | "notes">;

/** Próximos: de hoje em diante, do mais perto ao mais longe. Evento de hoje fica aqui o dia todo. */
export async function listUpcomingAll(today: string): Promise<TeamEvent[]> {
  const { data, error } = await supabaseAdmin
    .from("team_events")
    .select("*")
    .gte("event_date", today)
    .order("event_date", { ascending: true })
    .order("event_time", { ascending: true, nullsFirst: true });
  if (error) throw new Error(error.message);
  return data as TeamEvent[];
}

/** Eventos que já passaram (Relatórios → Eventos antigos), do mais recente ao mais antigo, por página. */
export async function listPastEventsPage(
  today: string,
  page: number,
  pageSize: number
): Promise<{ items: TeamEvent[]; total: number }> {
  const start = (page - 1) * pageSize;
  const { data, error, count } = await supabaseAdmin
    .from("team_events")
    .select("*", { count: "exact" })
    .lt("event_date", today)
    .order("event_date", { ascending: false })
    .order("event_time", { ascending: false, nullsFirst: false })
    .range(start, start + pageSize - 1);
  if (error) throw new Error(error.message);
  return { items: data as TeamEvent[], total: count ?? 0 };
}

/** Próximos eventos para o quadro do Início: de hoje até `days` dias à frente, no máximo `limit`. */
export async function listUpcomingEvents(today: string, days = 30, limit = 5): Promise<TeamEvent[]> {
  const until = new Date(`${today}T12:00:00Z`);
  until.setUTCDate(until.getUTCDate() + days);
  const { data, error } = await supabaseAdmin
    .from("team_events")
    .select("*")
    .gte("event_date", today)
    .lte("event_date", until.toISOString().slice(0, 10))
    .order("event_date", { ascending: true })
    .order("event_time", { ascending: true, nullsFirst: true })
    .limit(limit);
  if (error) throw new Error(error.message);
  return data as TeamEvent[];
}

export async function createEvent(input: EventFields & { created_by: string }): Promise<TeamEvent> {
  const { data, error } = await supabaseAdmin.from("team_events").insert(input).select("*").single();
  if (error) throw new Error(error.message);
  return data as TeamEvent;
}

export async function updateEvent(id: string, input: EventFields) {
  const { error } = await supabaseAdmin
    .from("team_events")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteEvent(id: string) {
  const { error } = await supabaseAdmin.from("team_events").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
