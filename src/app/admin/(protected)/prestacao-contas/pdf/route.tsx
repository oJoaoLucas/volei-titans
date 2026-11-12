import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { requireSession } from "@/lib/auth/session";
import { MONEY } from "@/lib/auth/roles";
import { PrestacaoPdf } from "@/lib/export/pdf/PrestacaoPdf";
import { formatDate, todayInSaoPaulo, MONTH_NAMES } from "@/lib/utils/format";
import { numberedCashBook, parseMonth } from "../ledger";

export async function GET(request: NextRequest) {
  await requireSession(MONEY);
  const yyyyMm = parseMonth(request.nextUrl.searchParams.get("mes"));
  const today = todayInSaoPaulo();
  const book = await numberedCashBook(yyyyMm);
  const monthLabel = `${MONTH_NAMES[Number(yyyyMm.slice(5, 7)) - 1]} de ${yyyyMm.slice(0, 4)}`;

  const buffer = await renderToBuffer(<PrestacaoPdf book={book} monthLabel={monthLabel} today={today} generatedAt={formatDate(today)} />);
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="titans_prestacao_contas_${yyyyMm}.pdf"`,
    },
  });
}
