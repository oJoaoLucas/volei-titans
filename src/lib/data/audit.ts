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

/** Registros de auditoria em páginas, do mais recente ao mais antigo; só leitura (nada aqui altera o histórico). */
export async function listAuditPage(params: { actions?: string[]; page: number; pageSize: number }) {
  const start = (params.page - 1) * params.pageSize;
  let query = supabaseAdmin
    .from("audit_log")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(start, start + params.pageSize - 1);
  if (params.actions && params.actions.length > 0) query = query.in("action", params.actions);
  const { data, error, count } = await query;
  if (error) throw new Error(error.message);
  return { entries: data, total: count ?? 0 };
}
