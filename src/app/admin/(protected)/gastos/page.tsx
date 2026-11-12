import { Paperclip, Receipt } from "@phosphor-icons/react/dist/ssr";
import { categoryLabel, EXPENSE_CATEGORIES, expenseSuggestions, FINANCE_METHODS, listExpenses, type Expense } from "@/lib/data/finance";
import { financeFileHref } from "@/lib/storage/finance";
import { requireSession } from "@/lib/auth/session";
import { MONEY } from "@/lib/auth/roles";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { MonthNav } from "@/components/admin/MonthNav";
import { EmptyState } from "@/components/brand/EmptyState";
import { ExpenseDialog } from "@/components/admin/financeiro/ExpenseDialog";
import { ExpenseCategoryBars } from "@/components/admin/financeiro/ExpenseCategoryBars";
import { formatCurrency, formatDate, todayInSaoPaulo, MONTH_NAMES } from "@/lib/utils/format";

export default async function GastosPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  await requireSession(MONEY);
  const params = await searchParams;
  const today = todayInSaoPaulo();
  const yyyyMm = typeof params.mes === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(params.mes) ? params.mes : today.slice(0, 7);

  const [expenses, suggestions] = await Promise.all([listExpenses(yyyyMm), expenseSuggestions()]);
  const total = expenses.reduce((a, e) => a + e.amount, 0);
  const missing = expenses.filter((e) => !e.receipt_path).length;
  const monthLabel = `${MONTH_NAMES[Number(yyyyMm.slice(5, 7)) - 1]} de ${yyyyMm.slice(0, 4)}`;

  const byCategory = EXPENSE_CATEGORIES.map(([key, label]) => ({
    key, label: label.split(" (")[0], total: expenses.filter((e) => e.category === key).reduce((a, e) => a + e.amount, 0),
  })).filter((c) => c.total > 0);

  // agrupa por dia (a lista já vem do mais novo para o mais antigo)
  const days: { date: string; items: Expense[] }[] = [];
  for (const e of expenses) {
    const last = days[days.length - 1];
    if (last?.date === e.spent_on) last.items.push(e);
    else days.push({ date: e.spent_on, items: [e] });
  }

  const dialogProps = { categories: EXPENSE_CATEGORIES, methods: FINANCE_METHODS, places: suggestions.places, descriptions: suggestions.descriptions, today };

  return (
    <div className="flex flex-col gap-5 pb-24">
      <PageHeader title="Gastos" description={`${monthLabel} · ${expenses.length === 0 ? "nenhum lançado" : `${expenses.length} ${expenses.length === 1 ? "lançamento" : "lançamentos"}`}`} />
      <div className="md:max-w-md">
        <MonthNav yyyyMm={yyyyMm} basePath="/admin/gastos" />
      </div>

      <div className="rounded-2xl bg-header px-4 py-4 text-header-foreground">
        <p className="text-sm text-header-foreground/80">Total gasto no mês (R$)</p>
        <p className="font-heading text-3xl leading-none">{formatCurrency(total)}</p>
        {missing > 0 && <p className="mt-1 text-sm text-header-foreground/70">{missing} {missing === 1 ? "gasto sem comprovante" : "gastos sem comprovante"}</p>}
      </div>

      {/* botão sempre à mão, mesmo no fim da lista, para lançar na hora da compra */}
      <div className="sticky bottom-4 z-10">
        <ExpenseDialog {...dialogProps} triggerClassName="flex h-11 w-full items-center justify-center gap-2 rounded-pill bg-primary text-base font-bold text-primary-foreground shadow-lg active:translate-y-px md:w-auto md:px-8">
          <Receipt className="size-6" weight="bold" /> Lançar gasto
        </ExpenseDialog>
      </div>

      {expenses.length === 0 ? (
        <EmptyState icon={Receipt} title="Nenhum gasto neste mês" description={`Toque em "Lançar gasto" quando comprar alguma coisa para o time. Leva uns 10 segundos.`} />
      ) : (
        <>
          <div className="flex flex-col gap-4">
            {days.map((day) => (
              <section key={day.date} aria-label={formatDate(day.date)}>
                <h2 className="mb-1 flex items-baseline justify-between gap-3 text-xl">
                  <span>{formatDate(day.date)}</span>
                  <span className="text-base font-semibold text-muted-foreground tabular-nums">{formatCurrency(day.items.reduce((a, e) => a + e.amount, 0))}</span>
                </h2>
                <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
                  {day.items.map((e) => {
                    const href = financeFileHref(e.receipt_path);
                    return (
                      <li key={e.id} className="flex items-stretch">
                        <ExpenseDialog
                          {...dialogProps}
                          expense={{ id: e.id, description: e.description, place: e.place, amount: e.amount, spent_on: e.spent_on, category: e.category, payment_method: e.payment_method, notes: e.notes, hasReceipt: !!e.receipt_path }}
                          receiptHref={href}
                          triggerLabel={`Editar gasto: ${e.description}`}
                          triggerClassName="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3 text-left"
                        >
                          <span className="min-w-0">
                            <span className="line-clamp-2 block text-base leading-snug font-bold">{e.description}</span>
                            <span className="line-clamp-2 block text-sm text-muted-foreground">{[e.place, categoryLabel(e.category)].filter(Boolean).join(" · ")}</span>
                            {!e.receipt_path && <span className="block text-xs text-muted-foreground">sem comprovante</span>}
                          </span>
                          <span className="shrink-0 text-base font-bold tabular-nums">{formatCurrency(e.amount)}</span>
                        </ExpenseDialog>
                        {href && (
                          <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Abrir comprovante" className="flex w-12 shrink-0 items-center justify-center text-primary">
                            <Paperclip className="size-6" />
                          </a>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>

          <Panel title="Por categoria">
            <ExpenseCategoryBars items={byCategory} />
          </Panel>
        </>
      )}
    </div>
  );
}
