import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function logAction(params: {
  actorName: string;
  action: string;
  entity: string;
  entityId?: string | null;
}) {
  const { error } = await supabaseAdmin.from("audit_log").insert({
    actor_name: params.actorName,
    action: params.action,
    entity: params.entity,
    entity_id: params.entityId ?? null,
  });
  if (error) {
    console.error("[audit_log] falha ao registrar:", error.message);
  }
}

export async function listAuditLog(limit = 200) {
  const { data, error } = await supabaseAdmin
    .from("audit_log")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return data;
}
