import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MONTH_NAMES } from "@/lib/utils/format";

function shiftMonth(yyyyMm: string, delta: number): string {
  const [y, m] = yyyyMm.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Navegação mês a mês (setas + nome do mês). */
export function MonthNav({ yyyyMm, basePath }: { yyyyMm: string; basePath: string }) {
  const [y, m] = yyyyMm.split("-").map(Number);
  const label = `${MONTH_NAMES[m - 1]} de ${y}`;

  return (
    <div className="flex items-center justify-between gap-2 rounded-card border border-border bg-card p-1.5">
      <Link
        href={`${basePath}?mes=${shiftMonth(yyyyMm, -1)}`}
        className="flex size-12 items-center justify-center rounded-pill hover:bg-muted"
        aria-label="Mês anterior"
      >
        <ChevronLeft className="size-6" />
      </Link>
      <p className="font-heading text-base uppercase">{label}</p>
      <Link
        href={`${basePath}?mes=${shiftMonth(yyyyMm, 1)}`}
        className="flex size-12 items-center justify-center rounded-pill hover:bg-muted"
        aria-label="Próximo mês"
      >
        <ChevronRight className="size-6" />
      </Link>
    </div>
  );
}
