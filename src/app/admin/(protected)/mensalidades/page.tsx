import Link from "next/link";
import { Wallet } from "@phosphor-icons/react/dist/ssr";
import { getFeesSummaryForMonth } from "@/lib/data/fees";
import { getSettings } from "@/lib/data/settings";
import { listActiveAthletesByCategory } from "@/lib/data/athletes";
import { MonthCategoryFilter } from "@/components/admin/MonthCategoryFilter";
import { GenerateFeesButton } from "@/components/admin/GenerateFeesButton";
import { DownloadMenu } from "@/components/admin/DownloadMenu";
import { MonthNav } from "@/components/admin/MonthNav";
import { DeleteMonthFeesButton } from "@/components/admin/DeleteMonthFeesButton";
import { ManualFeeDialog } from "@/components/admin/ManualFeeDialog";
import { FeeActions } from "@/components/admin/FeeActions";
import { FeeStatusBadge } from "@/components/brand/StatusBadge";
import { EmptyState } from "@/components/brand/EmptyState";
import { cn } from "cn";
import { formatCurrency, formatDate, todayInSaoPaulo, MONTH_NAMES } from "@/lib/utils/format";

const STATUS_TABS = [
  { key: "todas", label: "Todas" },
  { key: "abertas", label: "Em aberto" },
  { key: "atrasadas", label: "Atrasadas" },
  { key: "pagas", label: "Pagas" },
] as const;
type StatusKey = (typeof STATUS_TABS)[number]["key"];

export default async function MensalidadesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const yyyyMm = typeof params.mes === "string" && params.mes ? params.mes : todayInSaoPaulo().slice(0, 7);
  const status: StatusKey = STATUS_TABS.some((t) => t.key === params.status) ? (params.status as StatusKey) : "todas";

  const [{ received, pending, overdueCount, all }, settings, athletes] = await Promise.all([
    getFeesSummaryForMonth(yyyyMm),
    getSettings(),
    listActiveAthletesByCategory(null),
  ]);

  const today = todayInSaoPaulo();
  const dueDate = `${yyyyMm}-${String(settings.due_day).padStart(2, "0")}`;
  const isOverdue = (f: (typeof all)[number]) => f.status === "pendente" && f.due_date < today;
  const visible = all.filter((f) =>
    status === "abertas" ? f.status === "pendente" : status === "atrasadas" ? isOverdue(f) : status === "pagas" ? f.status === "pago" : true
  );

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-5xl md:text-6xl">Mensalidades</h1>
      <MonthNav yyyyMm={yyyyMm} basePath="/admin/mensalidades" extra={{ status: status === "todas" ? undefined : status }} />
      <MonthCategoryFilter categories={[]} defaultMonth={yyyyMm} hideCategory />

      {/* resumo do mês: um bloco só, sem três cards iguais */}
      <dl className="grid grid-cols-3 divide-x divide-header-foreground/20 rounded-3xl bg-header py-5 text-center text-header-foreground">
        <div className="px-2">
          <dd className="font-heading text-4xl leading-none sm:text-5xl">{formatCurrency(received)}</dd>
          <dt className="mt-1 text-sm text-header-foreground/80">Recebido</dt>
        </div>
        <div className="px-2">
          <dd className="font-heading text-4xl leading-none text-gold sm:text-5xl">{formatCurrency(pending)}</dd>
          <dt className="mt-1 text-sm text-header-foreground/80">Pendente</dt>
        </div>
        <div className="px-2">
          <dd className="font-heading text-4xl leading-none text-[#f2857f] sm:text-5xl">{overdueCount}</dd>
          <dt className="mt-1 text-sm text-header-foreground/80">Atrasadas</dt>
        </div>
      </dl>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <GenerateFeesButton yyyyMm={yyyyMm} />
        <DownloadMenu baseHref={`/admin/exportar/mensalidades?mes=${yyyyMm}`} />
        <ManualFeeDialog
          athletes={athletes}
          yyyyMm={yyyyMm}
          defaultAmount={Number(settings.fee_amount)}
          defaultDueDate={dueDate}
        />
        {all.some((f) => f.status === "pendente") && (
          <DeleteMonthFeesButton yyyyMm={yyyyMm} monthLabel={MONTH_NAMES[Number(yyyyMm.slice(5, 7)) - 1]} />
        )}
      </div>

      {all.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Nenhuma mensalidade nesse mês"
          description='Toque em "Gerar mensalidades do mês" para lançar para todos os atletas ativos.'
        />
      ) : (
        <>
          <nav aria-label="Filtrar por situação" className="flex flex-wrap gap-2">
            {STATUS_TABS.map((t) => (
              <Link
                key={t.key}
                href={`/admin/mensalidades?mes=${yyyyMm}${t.key === "todas" ? "" : `&status=${t.key}`}`}
                aria-current={status === t.key ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center rounded-full px-5 text-base font-semibold transition-colors",
                  status === t.key ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/70"
                )}
              >
                {t.label}
              </Link>
            ))}
          </nav>

          {visible.length === 0 ? (
            <p className="py-6 text-center text-muted-foreground">Nenhuma mensalidade nessa situação.</p>
          ) : (
            <ul className="divide-y divide-border">
              {visible.map((fee) => (
                <li key={fee.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/atletas/${fee.athlete_id}`} className="text-lg font-bold hover:underline">
                        {fee.athletes?.full_name}
                      </Link>
                      <FeeStatusBadge status={fee.status} overdue={isOverdue(fee)} />
                    </p>
                    <p className="text-muted-foreground">
                      {formatCurrency(fee.amount)}, vence em {formatDate(fee.due_date)}
                    </p>
                  </div>
                  <FeeActions fee={fee} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
