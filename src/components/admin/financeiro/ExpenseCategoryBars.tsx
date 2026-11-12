import { formatCurrency } from "@/lib/utils/format";

/** Gastos por categoria: nome, barra proporcional ao maior e valor. Sem gráfico, só barras simples. */
export function ExpenseCategoryBars({ items }: { items: { key: string; label: string; total: number }[] }) {
  if (items.length === 0) return <p className="text-muted-foreground">Nenhum gasto neste mês.</p>;
  const sorted = [...items].sort((a, b) => b.total - a.total);
  const max = sorted[0].total || 1;
  return (
    <ul className="flex flex-col gap-3">
      {sorted.map((c) => (
        <li key={c.key}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-semibold">{c.label}</span>
            <span className="tabular-nums">{formatCurrency(c.total)}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(3, (c.total / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
