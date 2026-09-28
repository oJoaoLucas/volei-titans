import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Settings } from "@/lib/types";

export async function getSettings(): Promise<Settings> {
  const { data, error } = await supabaseAdmin.from("settings").select("*").eq("id", 1).single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateSettings(input: {
  fee_amount: number;
  due_day: number;
  min_attendance_pct: number;
}) {
  const { error } = await supabaseAdmin.from("settings").update(input).eq("id", 1);
  if (error) throw new Error(error.message);
}
