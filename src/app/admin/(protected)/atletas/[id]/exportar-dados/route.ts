import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { seesTeam } from "@/lib/auth/roles";
import { logAction } from "@/lib/data/audit";
import { exportAthleteData } from "@/lib/data/ficha-completa";

/** Baixa tudo o que o sistema guarda do atleta (pedido do titular, LGPD art. 18). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return new NextResponse("Não autorizado", { status: 401 });
  // documentos de saúde e dados completos: só admin e comissão
  if (!seesTeam(session.role)) return new NextResponse("Sem acesso", { status: 403 });
  const { id } = await params;
  const data = await exportAthleteData(id);
  await logAction({ actorName: session.actorName, action: "exportou_dados_atleta", entity: "athletes", entityId: id });
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="dados-atleta-${id.slice(0, 8)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
