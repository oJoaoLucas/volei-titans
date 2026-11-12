import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/session";
import { seesMoney } from "@/lib/auth/roles";
import { financeFileUrls, isFinancePath } from "@/lib/storage/finance";

/** Abre um comprovante ou logo do financeiro: confere o login e redireciona para um link de 5 minutos. */
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse("Não autorizado", { status: 401 });
  if (!seesMoney(session.role)) return new NextResponse("Sem acesso", { status: 403 });
  const path = request.nextUrl.searchParams.get("p") ?? "";
  if (!isFinancePath(path)) return new NextResponse("Arquivo inválido", { status: 400 });
  const url = (await financeFileUrls([path], 300)).get(path);
  if (!url) return new NextResponse("Arquivo não encontrado", { status: 404 });
  return NextResponse.redirect(url);
}
