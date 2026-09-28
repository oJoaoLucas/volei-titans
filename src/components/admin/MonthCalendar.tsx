import Link from "next/link";
import { CaretLeft, CaretRight } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { MONTH_NAMES } from "@/lib/utils/format";

const WEEK = ["D", "S", "T", "Q", "Q", "S", "S"];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Move a data em N meses mantendo o dia (ou o último dia do mês, se não existir). */
export function shiftDate(date: string, months: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  return `${target.getUTCFullYear()}-${pad(target.getUTCMonth() + 1)}-${pad(Math.min(d, last))}`;
}

/**
 * Calendário do mês, sem JavaScript no navegador: cada dia é um link
 * (?data=AAAA-MM-DD). Dias com chamada feita ganham uma marca dourada.
 */
export function MonthCalendar({
  selected,
  today,
  marks,
  basePath,
}: {
  selected: string;
  today: string;
  marks: Record<string, number>;
  basePath: string;
}) {
  const [y, m] = selected.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();

  const cells: (string | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`),
  ];

  return (
    <div className="rounded-3xl bg-card p-4 ring-1 ring-border">
      <div className="mb-3 flex items-center justify-between">
        <Link
          href={`${basePath}?data=${shiftDate(selected, -1)}`}
          className="flex size-11 items-center justify-center rounded-full bg-secondary text-primary active:scale-95"
          aria-label="Mês anterior"
        >
          <CaretLeft className="size-5" weight="bold" />
        </Link>
        <p className="font-heading text-3xl tracking-wide">
          {MONTH_NAMES[m - 1]} <span className="text-muted-foreground">{y}</span>
        </p>
        <Link
          href={`${basePath}?data=${shiftDate(selected, 1)}`}
          className="flex size-11 items-center justify-center rounded-full bg-secondary text-primary active:scale-95"
          aria-label="Próximo mês"
        >
          <CaretRight className="size-5" weight="bold" />
        </Link>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center">
        {WEEK.map((w, i) => (
          <span key={i} className="pb-1 text-sm font-semibold text-muted-foreground">
            {w}
          </span>
        ))}
        {cells.map((date, i) => {
          if (!date) return <span key={`e${i}`} />;
          const day = Number(date.slice(8, 10));
          const isSelected = date === selected;
          const isToday = date === today;
          const done = marks[date] ?? 0;
          return (
            <Link
              key={date}
              href={`${basePath}?data=${date}`}
              aria-label={`${day} de ${MONTH_NAMES[m - 1]}${done ? `, ${done} chamada(s) feita(s)` : ""}`}
              aria-current={isSelected ? "date" : undefined}
              className={cn(
                "relative mx-auto flex size-11 flex-col items-center justify-center rounded-2xl text-base font-semibold transition-colors active:scale-95",
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : isToday
                    ? "bg-gold/25 text-foreground ring-2 ring-gold"
                    : "hover:bg-secondary"
              )}
            >
              {day}
              {done > 0 && (
                <span
                  className={cn(
                    "absolute bottom-1 h-1 w-4 rounded-full",
                    isSelected ? "bg-gold" : "bg-success"
                  )}
                />
              )}
            </Link>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-1 w-4 rounded-full bg-success" /> chamada feita
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-md bg-gold/25 ring-2 ring-gold" /> hoje
        </span>
      </div>
    </div>
  );
}
