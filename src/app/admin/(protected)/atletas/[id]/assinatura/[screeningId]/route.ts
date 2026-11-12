import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { seesTeam } from "@/lib/auth/roles";
import { logAction } from "@/lib/data/audit";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getDocumentUrl } from "@/lib/storage/documents";

/** Abre a assinatura da triagem: confere a sessão da comissão, registra quem abriu e redireciona para um link de 5 minutos. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; screeningId: string }> }) {
  const session = await getSession();
  if (!session) return new NextResponse("Não autorizado", { status: 401 });
  // documentos de saúde e dados completos: só admin e comissão
  if (!seesTeam(session.role)) return new NextResponse("Sem acesso", { status: 403 });
  const { id, screeningId } = await params;
  const { data } = await supabaseAdmin.from("health_screenings").select("signature_path").eq("id", screeningId).eq("athlete_id", id).maybeSingle();
  if (!data?.signature_path) return new NextResponse("Assinatura não encontrada", { status: 404 });
  const url = await getDocumentUrl(data.signature_path);
  if (!url) return new NextResponse("Não deu pra abrir a assinatura agora", { status: 502 });
  await logAction({ actorName: session.actorName, action: "abriu_assinatura", entity: "health_screenings", entityId: screeningId });
  return NextResponse.redirect(url);
}
