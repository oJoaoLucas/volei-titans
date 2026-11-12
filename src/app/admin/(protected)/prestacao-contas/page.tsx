import { FilePdf, FileXls, FileZip, Paperclip } from "@phosphor-icons/react/dist/ssr";
import { requireSession } from "@/lib/auth/session";
import { MONEY } from "@/lib/auth/roles";
import { methodLabel } from "@/lib/data/finance";
import { financeFileHref } from "@/lib/storage/finance";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { MonthNav } from "@/components/admin/MonthNav";
import { ExpenseCategoryBars } from "@/components/admin/financeiro/ExpenseCategoryBars";
import { cn } from "cn";
import { formatCurrency, formatDate, todayInSaoPaulo, MONTH_NAMES } from "@/lib/utils/format";
import { KIND_LABEL, numberedCashBook, parseMonth } from "./ledger";

function Box({ label, value, tone }: { label: string; value: number; tone?: "in" | "out" }) {
  return (
    <div className="rounded-2xl border border-border bg-card px-4 py-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn("font-heading text-xl leading-none tabular-nums", tone === "in" && "text-success", tone === "out" && "text-destructive")}>{formatCurrency(value)}</dd>
    </div>
  );
}

export default async function PrestacaoContasPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  await requireSession(MONEY);
  const params = await searchParams;
  const yyyyMm = parseMonth(typeof params.mes === "string" ? params.mes : null);
  const book = await numberedCashBook(yyyyMm);
  const today = todayInSaoPaulo();
  const monthLabel = `${MONTH_NAMES[Number(yyyyMm.slice(5, 7)) - 1]} de ${yyyyMm.slice(0, 4)}`;
  const withoutReceipt = book.entries.filter((e) => !e.receipt_path).length;
  const withReceipt = book.entries.length - withoutReceipt;
  const paid = book.feesOfMonth.filter((f) => f.status === "pago");

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Prestação de contas" description={monthLabel} />
      <div className="md:max-w-md">
        <MonthNav yyyyMm={yyyyMm} basePath="/admin/prestacao-contas" />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <a href={`/admin/prestacao-contas/planilha?mes=${yyyyMm}`} className="inline-flex h-10 items-center justify-center gap-2 rounded-pill bg-primary px-5 text-base font-bold text-primary-foreground hover:bg-primary/90">
          <FileXls className="size-5" /> Baixar planilha
        </a>
        <a href={`/admin/prestacao-contas/pdf?mes=${yyyyMm}`} className="inline-flex h-10 items-center justify-center gap-2 rounded-pill bg-primary px-5 text-base font-bold text-primary-foreground hover:bg-primary/90">
          <FilePdf className="size-5" /> Baixar PDF
        </a>
        {withReceipt > 0 ? (
          <a href={`/admin/prestacao-contas/comprovantes?mes=${yyyyMm}`} className="inline-flex h-10 items-center justify-center gap-2 rounded-pill border border-border bg-background px-5 text-base font-bold hover:bg-muted">
            <FileZip className="size-5" /> Baixar comprovantes (.zip)
          </a>
        ) : (
          <span className="inline-flex h-10 items-center justify-center gap-2 rounded-pill border border-border px-5 text-base font-bold text-muted-foreground opacity-60">
            <FileZip className="size-5" /> Nenhum comprovante neste mês
          </span>
        )}
      </div>

      {withoutReceipt > 0 && (
        <p className="rounded-2xl bg-gold/20 px-4 py-3 font-semibold">
          {withoutReceipt} {withoutReceipt === 1 ? "lançamento sem comprovante" : "lançamentos sem comprovante"} neste mês. Anexe antes de prestar contas.
        </p>
      )}

      <Panel title="Saldo do mês">
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <Box label="Saldo anterior" value={book.opening} />
          <Box label="+ Mensalidades" value={book.inFees} tone="in" />
          <Box label="+ Patrocínios" value={book.inSponsors} tone="in" />
          <Box label="+ Outras entradas" value={book.inOther} tone="in" />
          <Box label="− Gastos" value={book.out} tone="out" />
          <div className="rounded-2xl bg-header px-4 py-3 text-header-foreground">
            <dt className="text-sm text-header-foreground/80">= Saldo final</dt>
            <dd className="font-heading text-xl leading-none tabular-nums">{formatCurrency(book.closing)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-muted-foreground">O saldo vale desde o começo do sistema e conta o dinheiro na data em que entrou ou saiu (regime de caixa).</p>
      </Panel>

      <Panel title="Livro caixa">
        {book.entries.length === 0 ? (
          <p className="text-muted-foreground">Nenhuma entrada ou saída neste mês.</p>
        ) : (
          <ul className="divide-y divide-border">
            {book.entries.map((e) => {
              const href = financeFileHref(e.receipt_path);
              return (
                <li key={e.n} className="flex items-center gap-3 py-3">
                  <span className="w-8 shrink-0 text-center text-sm font-bold text-muted-foreground tabular-nums">{e.n}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{e.who}</p>
                    <p className="truncate text-sm text-muted-foreground">{formatDate(e.date)} · {KIND_LABEL[e.kind]} · {e.detail}{e.method ? ` · ${methodLabel(e.method)}` : ""}</p>
                    {!href && <p className="text-xs text-muted-foreground">sem comprovante</p>}
                  </div>
                  <span className={cn("shrink-0 font-bold tabular-nums", e.amount >= 0 ? "text-success" : "text-destructive")}>
                    {e.amount >= 0 ? "+" : "−"} {formatCurrency(Math.abs(e.amount))}
                  </span>
                  {href && (
                    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Abrir comprovante do lançamento ${e.n}`} className="flex size-10 shrink-0 items-center justify-center text-primary">
                      <Paperclip className="size-5" />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel title="Mensalidades do mês">
        {book.feesOfMonth.length === 0 ? (
          <p className="text-muted-foreground">Nenhuma mensalidade lançada para {monthLabel}.</p>
        ) : (
          <>
            <p className="mb-2 text-sm text-muted-foreground">{paid.length} de {book.feesOfMonth.length} pagaram.</p>
            <ul className="divide-y divide-border">
              {book.feesOfMonth.map((f, i) => {
                const href = financeFileHref(f.receipt_path);
                const late = f.status !== "pago" && f.due_date < today;
                return (
                  <li key={i} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{f.name}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        {f.status === "pago" ? `Pago em ${formatDate(f.paid_at?.slice(0, 10))}${f.method ? ` · ${methodLabel(f.method)}` : ""}` : `Vence em ${formatDate(f.due_date)}`}
                      </p>
                    </div>
                    <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-sm font-semibold", f.status === "pago" ? "bg-success/15 text-success" : late ? "bg-destructive/10 text-destructive" : "bg-secondary text-secondary-foreground")}>
                      {f.status === "pago" ? "Pago" : late ? "Atrasado" : "Pendente"}
                    </span>
                    <span className="w-24 shrink-0 text-right tabular-nums">{formatCurrency(f.amount)}</span>
                    {href && (
                      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Abrir comprovante de ${f.name}`} className="flex size-10 shrink-0 items-center justify-center text-primary">
                        <Paperclip className="size-5" />
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Panel>

      <Panel title="Gastos por categoria">
        <ExpenseCategoryBars items={book.byCategory} />
      </Panel>
    </div>
  );
}
