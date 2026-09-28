import { getMonthlyAttendanceReport } from "@/lib/data/attendance-report";
import { listCategories } from "@/lib/data/categories";
import { getSettings } from "@/lib/data/settings";
import { MonthCategoryFilter } from "@/components/admin/MonthCategoryFilter";
import { DownloadMenu } from "@/components/admin/DownloadMenu";
import { EmptyState } from "@/components/brand/EmptyState";
import { ChartColumnBig } from "lucide-react";
import { cn } from "cn";
import { formatDate, todayInSaoPaulo } from "@/lib/utils/format";

const STATUS_LETTER: Record<string, string> = { presente: "P", faltou: "F", justificada: "J" };

export default async function PresencaPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const yyyyMm = typeof params.mes === "string" && params.mes ? params.mes : todayInSaoPaulo().slice(0, 7);
  const categoryId = typeof params.categoria === "string" && params.categoria ? params.categoria : null;

  const [{ trainings, rows }, categories, settings] = await Promise.all([
    getMonthlyAttendanceReport(yyyyMm, categoryId),
    listCategories(),
    getSettings(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl">Presença do mês</h1>
      <MonthCategoryFilter categories={categories} defaultMonth={yyyyMm} />
      <DownloadMenu
        baseHref={`/admin/exportar/presenca?mes=${yyyyMm}${categoryId ? `&categoria=${categoryId}` : ""}`}
      />

      {trainings.length === 0 || rows.length === 0 ? (
        <EmptyState
          icon={ChartColumnBig}
          title="Nada para mostrar nesse mês"
          description="Sem treinos realizados ou atletas ativos nesse filtro."
        />
      ) : (
        <div className="overflow-x-auto rounded-card border border-border">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="sticky left-0 bg-muted/50 px-3 py-2 text-sm">Atleta</th>
                {trainings.map((t) => (
                  <th key={t.id} className="px-2 py-2 text-center text-sm whitespace-nowrap">
                    {formatDate(t.date).slice(0, 5)}
                  </th>
                ))}
                <th className="px-2 py-2 text-center text-sm">%</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.athlete.id} className="border-b border-border last:border-0">
                  <td className="sticky left-0 bg-background px-3 py-2 font-bold whitespace-nowrap">
                    {row.athlete.full_name}
                  </td>
                  {trainings.map((t) => {
                    const status = row.cells[t.id];
                    return (
                      <td key={t.id} className="px-2 py-2 text-center">
                        {status ? STATUS_LETTER[status] : "—"}
                      </td>
                    );
                  })}
                  <td
                    className={cn(
                      "px-2 py-2 text-center font-bold",
                      row.pct !== null && row.pct < settings.min_attendance_pct && "text-destructive"
                    )}
                  >
                    {row.pct !== null ? `${row.pct}%` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-sm text-muted-foreground">
        P = Presente · F = Faltou · J = Justificada · vermelho = abaixo de {settings.min_attendance_pct}%
      </p>
    </div>
  );
}
