import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { TrialRequest, TrialStatus } from "@/lib/types";

export async function createTrialRequest(input: {
  full_name: string;
  phone: string;
  category_ids: string[];
}): Promise<TrialRequest> {
  const { data, error } = await supabaseAdmin.from("trial_requests").insert(input).select("*").single();
  if (error) throw new Error(error.message);
  return data as TrialRequest;
}

/** Pedido ainda aberto (novo ou agendado) com o mesmo telefone: evita duplicar por toque duplo. */
export async function findOpenTrialRequestByPhone(phone: string): Promise<TrialRequest | null> {
  const { data, error } = await supabaseAdmin
    .from("trial_requests")
    .select("*")
    .eq("phone", phone)
    .in("status", ["novo", "agendada"])
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as TrialRequest | null) ?? null;
}

/** Todos os pedidos, do mais recente para o mais antigo; a tela separa por situação. */
export async function listTrialRequests(): Promise<TrialRequest[]> {
  const { data, error } = await supabaseAdmin
    .from("trial_requests")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data as TrialRequest[];
}

export async function countNewTrialRequests(): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from("trial_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "novo");
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function countScheduledTrials(): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from("trial_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "agendada");
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function getTrialRequest(id: string): Promise<TrialRequest | null> {
  const { data, error } = await supabaseAdmin.from("trial_requests").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as TrialRequest | null) ?? null;
}

export async function updateTrialRequest(
  id: string,
  patch: Partial<{ status: TrialStatus; scheduled_date: string | null; admin_note: string | null }>
) {
  const { error } = await supabaseAdmin.from("trial_requests").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteTrialRequest(id: string) {
  const { error } = await supabaseAdmin.from("trial_requests").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
