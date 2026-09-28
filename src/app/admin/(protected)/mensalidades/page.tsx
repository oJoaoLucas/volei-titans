import { Wallet } from "lucide-react";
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
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency, formatDate, todayInSaoPaulo, MONTH_NAMES } from "@/lib/utils/format";

export default async function MensalidadesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const yyyyMm = typeof params.mes === "string" && params.mes ? params.mes : todayInSaoPaulo().slice(0, 7);

  const [{ received, pending, overdueCount, all }, settings, athletes] = await Promise.all([
    getFeesSummaryForMonth(yyyyMm),
    getSettings(),
    listActiveAthletesByCategory(null),
  ]);

  const today = todayInSaoPaulo();
  const dueDate = `${yyyyMm}-${String(settings.due_day).padStart(2, "0")}`;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl">Mensalidades</h1>
      <MonthNav yyyyMm={yyyyMm} basePath="/admin/mensalidades" />
      <MonthCategoryFilter categories={[]} defaultMonth={yyyyMm} hideCategory />

      <div className="grid grid-cols-3 gap-2">
        <Card>
          <CardContent className="flex flex-col items-center gap-1 px-2 text-center">
            <p className="text-sm text-muted-foreground">Recebido</p>
            <p className="text-lg font-bold text-success">{formatCurrency(received)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center gap-1 px-2 text-center">
            <p className="text-sm text-muted-foreground">Pendente</p>
            <p className="text-lg font-bold text-gold-text">{formatCurrency(pending)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col items-center gap-1 px-2 text-center">
            <p className="text-sm text-muted-foreground">Atrasados</p>
            <p className="text-lg font-bold text-destructive">{overdueCount}</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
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
        <div className="flex flex-col gap-3">
          {all.map((fee) => {
            const overdue = fee.status === "pendente" && fee.due_date < today;
            return (
              <Card key={fee.id}>
                <CardContent className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-bold">{fee.athletes?.full_name}</p>
                      <p className="text-muted-foreground">
                        {formatCurrency(fee.amount)} · vence {formatDate(fee.due_date)}
                      </p>
                    </div>
                    <FeeStatusBadge status={fee.status} overdue={overdue} />
                  </div>
                  <FeeActions fee={fee} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
