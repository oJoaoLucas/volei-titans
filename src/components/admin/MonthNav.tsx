import Link from "next/link";
import { CaretLeft, CaretRight } from "@phosphor-icons/react/dist/ssr";
import { MONTH_NAMES } from "@/lib/utils/format";

export function shiftMonth(yyyyMm: string, delta: number): string {
  const [y, m] = yyyyMm.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function buildHref(basePath: string, yyyyMm: string, extra: Record<string, string | undefined>) {
  const p = new URLSearchParams();
  p.set("mes", yyyyMm);
  for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
  return `${basePath}?${p.toString()}`;
}

/** Navegação mês a mês: setas + nome do mês. `extra` mantém outros filtros da tela. */
export function MonthNav({
  yyyyMm,
  basePath,
  extra = {},
}: {
  yyyyMm: string;
  basePath: string;
  extra?: Record<string, string | undefined>;
}) {
  const [y, m] = yyyyMm.split("-").map(Number);

  return (
    <div className="flex items-center justify-between gap-2 rounded-full bg-secondary p-1.5">
      <Link
        href={buildHref(basePath, shiftMonth(yyyyMm, -1), extra)}
        className="flex size-12 items-center justify-center rounded-full bg-card text-primary shadow-sm active:scale-95"
        aria-label="Mês anterior"
      >
        <CaretLeft className="size-6" weight="bold" />
      </Link>
      <p className="font-heading text-3xl tracking-wide">
        {MONTH_NAMES[m - 1]} <span className="text-muted-foreground">{y}</span>
      </p>
      <Link
        href={buildHref(basePath, shiftMonth(yyyyMm, 1), extra)}
        className="flex size-12 items-center justify-center rounded-full bg-card text-primary shadow-sm active:scale-95"
        aria-label="Próximo mês"
      >
        <CaretRight className="size-6" weight="bold" />
      </Link>
    </div>
  );
}
