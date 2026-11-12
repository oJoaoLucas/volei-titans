import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { seesTeam } from "@/lib/auth/roles";
import { logAction } from "@/lib/data/audit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getDocumentUrl } from "@/lib/storage/documents";

/** Abre o atestado: confere a sessão da comissão, registra quem abriu e redireciona para um link de 5 minutos. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; certId: string }> }) {
  const session = await getSession();
  if (!session) return new NextResponse("Não autorizado", { status: 401 });
  // documentos de saúde e dados completos: só admin e comissão
  if (!seesTeam(session.role)) return new NextResponse("Sem acesso", { status: 403 });
  const { id, certId } = await params;
  const { data } = await supabaseAdmin.from("medical_certificates").select("storage_path").eq("id", certId).eq("athlete_id", id).maybeSingle();
  if (!data) return new NextResponse("Atestado não encontrado", { status: 404 });
  const url = await getDocumentUrl(data.storage_path);
  if (!url) return new NextResponse("Não deu pra abrir o atestado agora", { status: 502 });
  await logAction({ actorName: session.actorName, action: "abriu_atestado", entity: "medical_certificates", entityId: certId });
  return NextResponse.redirect(url);
}
