import Link from "next/link";
import { CheckCircle, Paperclip, Wallet } from "@phosphor-icons/react/dist/ssr";
import { getFeesSummaryForMonth } from "@/lib/data/fees";
import { financeFileHref } from "@/lib/storage/finance";
import { getSettings } from "@/lib/data/settings";
import { listActiveAthletesByCategory } from "@/lib/data/athletes";
import { PageHeader } from "@/components/admin/PageHeader";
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
  // atletas ativos que ainda não têm mensalidade neste mês (é para eles que "Gerar" cria cobrança)
  const withFee = new Set(all.map((f) => f.athlete_id));
  const missingCount = athletes.filter((a) => !withFee.has(a.id)).length;
  const monthLabel = `${MONTH_NAMES[Number(yyyyMm.slice(5, 7)) - 1]} de ${yyyyMm.slice(0, 4)}`;
  const counts = {
    todas: all.length,
    abertas: all.filter((f) => f.status === "pendente").length,
    atrasadas: all.filter(isOverdue).length,
    pagas: all.filter((f) => f.status === "pago").length,
  };
  const settled = all.length > 0 && counts.abertas === 0;
  const visible = all.filter((f) =>
    status === "abertas" ? f.status === "pendente" : status === "atrasadas" ? isOverdue(f) : status === "pagas" ? f.status === "pago" : true
  );

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Mensalidades"
        description={`${monthLabel} · ${all.length === 0 ? "nenhuma lançada" : `${all.length} ${all.length === 1 ? "lançada" : "lançadas"}`}`}
      />
      <div className="md:max-w-md">
        <MonthNav yyyyMm={yyyyMm} basePath="/admin/mensalidades" extra={{ status: status === "todas" ? undefined : status }} />
      </div>

      {/* dinheiro de um lado, quantidade do outro */}
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-header px-4 py-4 text-header-foreground">
          <dt className="text-sm text-header-foreground/80">Recebido (R$)</dt>
          <dd className="font-heading text-2xl leading-none sm:text-3xl">{formatCurrency(received)}</dd>
          <p className="mt-1 text-sm text-header-foreground/70">
            {counts.pagas} {counts.pagas === 1 ? "mensalidade paga" : "mensalidades pagas"}
          </p>
        </div>
        <div className="rounded-2xl bg-header px-4 py-4 text-header-foreground">
          <dt className="text-sm text-header-foreground/80">A receber (R$)</dt>
          <dd className="font-heading text-2xl leading-none text-gold sm:text-3xl">{formatCurrency(pending)}</dd>
          <p className="mt-1 text-sm text-header-foreground/70">
            {counts.abertas} {counts.abertas === 1 ? "mensalidade em aberto" : "mensalidades em aberto"}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card px-4 py-4">
          <dt className="text-sm text-muted-foreground">Atrasadas (quantidade)</dt>
          <dd className={cn("font-heading text-2xl leading-none sm:text-3xl", overdueCount > 0 && "text-destructive")}>{overdueCount}</dd>
          <p className="mt-1 text-sm text-muted-foreground">{overdueCount === 1 ? "mensalidade venceu" : "mensalidades venceram"} sem pagamento</p>
        </div>
      </dl>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <GenerateFeesButton yyyyMm={yyyyMm} monthLabel={monthLabel} missingCount={missingCount} defaultAmount={settings.fee_amount} dueDay={settings.due_day} />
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
          title="Nenhuma mensalidade lançada neste mês"
          description={`Ainda não há cobrança em ${monthLabel}. Toque em "Gerar mensalidades do mês" para lançar para os ${athletes.length} atletas ativos.`}
        />
      ) : (
        <>
          {settled && (
            <p className="flex items-center gap-2 rounded-2xl bg-success/15 px-4 py-3 font-semibold text-success">
              <CheckCircle className="size-6 shrink-0" weight="fill" />
              Mês quitado: {all.length === 1 ? "a única mensalidade lançada está paga" : `as ${all.length} mensalidades lançadas estão pagas`}.
              {missingCount > 0 && <span className="font-medium"> {missingCount} atleta(s) ativo(s) ainda sem cobrança.</span>}
            </p>
          )}
          <nav aria-label="Filtrar por situação" className="flex flex-wrap gap-2">
            {STATUS_TABS.map((t) => (
              <Link
                key={t.key}
                href={`/admin/mensalidades?mes=${yyyyMm}${t.key === "todas" ? "" : `&status=${t.key}`}`}
                aria-current={status === t.key ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center rounded-full px-4 text-base font-semibold transition-[background-color,color] duration-150",
                  status === t.key ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/70"
                )}
              >
                {t.label}
                <span className={cn("ml-2 rounded-full px-1.5 text-sm font-bold", status === t.key ? "bg-white/20" : "bg-background")}>{counts[t.key]}</span>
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
                      <Link href={`/admin/atletas/${fee.athlete_id}`} className="text-base font-bold hover:underline">
                        {fee.athletes?.full_name}
                      </Link>
                      <FeeStatusBadge status={fee.status} overdue={isOverdue(fee)} />
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 text-muted-foreground">
                      <span>
                        {formatCurrency(fee.amount)}, vence em {formatDate(fee.due_date)}
                      </span>
                      {fee.status === "pago" && financeFileHref(fee.receipt_path) && (
                        <a
                          href={financeFileHref(fee.receipt_path)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Ver o comprovante de ${fee.athletes?.full_name}`}
                          className="inline-flex h-9 items-center gap-1 text-sm font-semibold text-primary underline"
                        >
                          <Paperclip className="size-4" /> Comprovante
                        </a>
                      )}
                    </p>
                  </div>
                  <FeeActions fee={fee} receiptHref={fee.status === "pago" ? financeFileHref(fee.receipt_path) : null} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
