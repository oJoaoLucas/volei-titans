import { cn } from "cn";
import { formatDelta } from "@/lib/ficha/calculo";

/** Variação de nota: verde quando subiu, vermelho quando caiu, neutro quando igual ou sem comparação. */
export function Delta({ value, className }: { value: number | null; className?: string }) {
  const text = formatDelta(value);
  const tone =
    value === null || value === 0 ? "text-muted-foreground" : value > 0 ? "text-success" : "text-destructive";
  const spoken =
    value === null ? "sem comparação" : value === 0 ? "igual à anterior" : `${value > 0 ? "subiu" : "caiu"} ${text.slice(1)}`;
  return (
    <span className={cn("font-bold tabular-nums", tone, className)}>
      <span aria-hidden>{text}</span>
      <span className="sr-only">{spoken}</span>
    </span>
  );
}
