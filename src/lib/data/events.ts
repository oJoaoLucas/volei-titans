import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { TeamEvent } from "@/lib/types";

type EventFields = Pick<TeamEvent, "title" | "event_date" | "event_time" | "location" | "city" | "notes">;

/**
 * Próximos (de hoje em diante, do mais perto ao mais longe) e os que já passaram
 * (do mais recente ao mais antigo, até `pastLimit`). Evento de hoje fica em "próximos" o dia todo.
 */
export async function listEvents(today: string, pastLimit = 20): Promise<{ upcoming: TeamEvent[]; past: TeamEvent[] }> {
  const [upcoming, past] = await Promise.all([
    supabaseAdmin
      .from("team_events")
      .select("*")
      .gte("event_date", today)
      .order("event_date", { ascending: true })
      .order("event_time", { ascending: true, nullsFirst: true }),
    supabaseAdmin
      .from("team_events")
      .select("*")
      .lt("event_date", today)
      .order("event_date", { ascending: false })
      .order("event_time", { ascending: false, nullsFirst: false })
      .limit(pastLimit),
  ]);
  if (upcoming.error) throw new Error(upcoming.error.message);
  if (past.error) throw new Error(past.error.message);
  return { upcoming: upcoming.data as TeamEvent[], past: past.data as TeamEvent[] };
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
