import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { nowTimeInSaoPaulo, todayInSaoPaulo } from "@/lib/utils/format";
import type { NoticeKind, TeamNotice } from "@/lib/types";

/** Sem data: fica até remover. Só data: vale o dia inteiro. Data e hora: vale até a hora marcada. */
export function isNoticeActive(notice: Pick<TeamNotice, "event_date" | "event_time">, today: string, nowTime: string) {
  if (!notice.event_date) return true;
  if (notice.event_date > today) return true;
  if (notice.event_date < today) return false;
  return notice.event_time ? notice.event_time.slice(0, 5) >= nowTime : true;
}

/** Itens ainda válidos: os com data primeiro (o mais próximo no topo), depois os sem data, do mais novo. */
export async function listActiveNotices(): Promise<TeamNotice[]> {
  const { data, error } = await supabaseAdmin
    .from("team_notices")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);

  const today = todayInSaoPaulo();
  const nowTime = nowTimeInSaoPaulo();
  const active = (data as TeamNotice[]).filter((n) => isNoticeActive(n, today, nowTime));
  const stamp = (n: TeamNotice) => `${n.event_date}${n.event_time ?? "00:00"}`;
  return [
    ...active.filter((n) => n.event_date).sort((a, b) => stamp(a).localeCompare(stamp(b))),
    ...active.filter((n) => !n.event_date),
  ];
}

export async function createNotice(input: {
  kind: NoticeKind;
  title: string;
  body: string | null;
  event_date: string | null;
  event_time: string | null;
  created_by: string;
}): Promise<TeamNotice> {
  const { data, error } = await supabaseAdmin.from("team_notices").insert(input).select("*").single();
  if (error) throw new Error(error.message);
  return data as TeamNotice;
}

export async function deleteNotice(id: string) {
  const { error } = await supabaseAdmin.from("team_notices").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
