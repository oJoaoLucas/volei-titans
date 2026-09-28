import Link from "next/link";
import { CalendarCheck, CaretRight, ChartBar, UsersThree, WhatsappLogo, Warning } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { getMonthlyAttendanceReport } from "@/lib/data/attendance-report";
import { listTrainingsWithCounts } from "@/lib/data/trainings";
import { listCategories } from "@/lib/data/categories";
import { getSettings } from "@/lib/data/settings";
import { MonthNav } from "@/components/admin/MonthNav";
import { TurmaFilter } from "@/components/admin/TurmaFilter";
import { DownloadMenu } from "@/components/admin/DownloadMenu";
import { EmptyState } from "@/components/brand/EmptyState";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { Button } from "@/components/ui/button";
import { whatsappFaltas } from "@/lib/utils/whatsapp";
import { WEEKDAY_NAMES, formatDate, todayInSaoPaulo } from "@/lib/utils/format";

const TABS = [
  { value: "treinos", label: "Treinos", icon: CalendarCheck },
  { value: "atletas", label: "Atletas", icon: UsersThree },
  { value: "presenca", label: "Tabela P/F/J", icon: ChartBar },
] as const;

const STATUS_LETTER: Record<string, string> = { presente: "P", faltou: "F", justificada: "J" };
const STATUS_STYLE: Record<string, string> = {
  presente: "bg-success/15 text-success",
  faltou: "bg-destructive/15 text-destructive",
  justificada: "bg-gold/25 text-gold-text",
};

function pctColor(pct: number | null, min: number) {
  if (pct === null) return "text-muted-foreground";
  return pct < min ? "text-destructive" : "text-success";
}

export default async function RelatoriosPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const yyyyMm = typeof params.mes === "string" && /^\d{4}-\d{2}$/.test(params.mes) ? params.mes : todayInSaoPaulo().slice(0, 7);
  const categoryId = typeof params.categoria === "string" && params.categoria ? params.categoria : null;
  const aba = TABS.some((t) => t.value === params.aba) ? (params.aba as (typeof TABS)[number]["value"]) : "treinos";

  const [y, m] = yyyyMm.split("-").map(Number);
  const from = `${yyyyMm}-01`;
  const to = `${yyyyMm}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`;

  const [categories, settings, report, trainings] = await Promise.all([
    listCategories(),
    getSettings(),
    getMonthlyAttendanceReport(yyyyMm, categoryId),
    listTrainingsWithCounts({ from, to, categoryId }),
  ]);

  const keep = { categoria: categoryId ?? undefined };
  const tabHref = (value: string) => {
    const p = new URLSearchParams({ aba: value, mes: yyyyMm });
    if (categoryId) p.set("categoria", categoryId);
    return `/admin/relatorios?${p.toString()}`;
  };
  const doneTrainings = trainings.filter((t) => t.counts.presente + t.counts.faltou + t.counts.justificada > 0);
  const avgPct = (() => {
    const values = report.rows.map((r) => r.pct).filter((p): p is number => p !== null);
    return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null;
  })();
  const exportHref = `/admin/exportar/presenca?mes=${yyyyMm}${categoryId ? `&categoria=${categoryId}` : ""}`;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-5xl">Relatórios</h1>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="md:w-[26rem]">
          <MonthNav yyyyMm={yyyyMm} basePath="/admin/relatorios" extra={{ aba, ...keep }} />
        </div>
        <TurmaFilter categories={categories} />
        <div className="md:ml-auto">
          <DownloadMenu baseHref={exportHref} label="Baixar presença" />
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-full bg-secondary p-1.5" role="tablist">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = aba === tab.value;
          return (
            <Link
              key={tab.value}
              href={tabHref(tab.value)}
              role="tab"
              aria-selected={active}
              className={cn(
                "flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-4 text-base font-semibold whitespace-nowrap transition-colors",
                active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="size-5" weight={active ? "fill" : "regular"} />
              {tab.label}
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-secondary py-4">
          <p className="font-heading text-5xl leading-none">{doneTrainings.length}</p>
          <p className="mt-1 text-sm font-semibold text-muted-foreground">chamadas feitas</p>
        </div>
        <div className="rounded-2xl bg-secondary py-4">
          <p className={cn("font-heading text-5xl leading-none", pctColor(avgPct, settings.min_attendance_pct))}>
            {avgPct !== null ? `${avgPct}%` : "-"}
          </p>
          <p className="mt-1 text-sm font-semibold text-muted-foreground">presença média</p>
        </div>
        <div className="rounded-2xl bg-secondary py-4">
          <p className="font-heading text-5xl leading-none">{report.rows.length}</p>
          <p className="mt-1 text-sm font-semibold text-muted-foreground">atletas ativos</p>
        </div>
      </div>

      {aba === "treinos" && (
        <section>
          {doneTrainings.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="Nenhuma chamada nesse mês"
              description="Quando você fizer a chamada de um treino, ele aparece aqui com a contagem de presença."
            />
          ) : (
            <ul className="divide-y divide-border">
              {doneTrainings.map((t) => {
                const total = t.counts.presente + t.counts.faltou + t.counts.justificada;
                const base = total - t.counts.justificada;
                const pct = base > 0 ? Math.round((t.counts.presente / base) * 100) : null;
                const [ty, tm, td] = t.date.split("-").map(Number);
                const weekday = WEEKDAY_NAMES[new Date(Date.UTC(ty, tm - 1, td)).getUTCDay()];
                return (
                  <li key={t.id}>
                    <Link href={`/admin/chamada/${t.id}`} className="flex items-center gap-4 py-4">
                      <div className="w-16 shrink-0 text-center">
                        <p className="font-heading text-4xl leading-none">{String(td).padStart(2, "0")}</p>
                        <p className="text-xs font-semibold text-muted-foreground">{weekday.slice(0, 3).toUpperCase()}</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-lg leading-tight font-bold">{t.categories?.name ?? "Todas as turmas"}</p>
                        <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-secondary" aria-hidden>
                          <span className="bg-success" style={{ width: `${(t.counts.presente / total) * 100}%` }} />
                          <span className="bg-gold" style={{ width: `${(t.counts.justificada / total) * 100}%` }} />
                          <span className="bg-destructive" style={{ width: `${(t.counts.faltou / total) * 100}%` }} />
                        </div>
                        <p className="mt-1.5 text-sm text-muted-foreground">
                          {t.counts.presente} presentes, {t.counts.faltou} faltas
                          {t.counts.justificada > 0 ? `, ${t.counts.justificada} justificadas` : ""}
                        </p>
                      </div>
                      <p className={cn("font-heading text-4xl", pctColor(pct, settings.min_attendance_pct))}>
                        {pct !== null ? `${pct}%` : "-"}
                      </p>
                      <CaretRight className="size-5 text-muted-foreground" weight="bold" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {aba === "atletas" && (
        <section>
          {report.rows.length === 0 || report.trainings.length === 0 ? (
            <EmptyState
              icon={UsersThree}
              title="Nada para mostrar"
              description="Sem chamadas no mês ou sem atletas ativos nessa turma."
            />
          ) : (
            <ul className="divide-y divide-border">
              {[...report.rows]
                .sort((a, b) => (a.pct ?? 101) - (b.pct ?? 101))
                .map((row) => {
                  const low = row.pct !== null && row.pct < settings.min_attendance_pct;
                  return (
                    <li key={row.athlete.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
                      <AthleteAvatar name={row.athlete.full_name} />
                      <div className="min-w-0 flex-1 basis-48">
                        <Link href={`/admin/atletas/${row.athlete.id}`} className="text-lg leading-tight font-bold hover:underline">
                          {row.athlete.full_name}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {row.presences} presenças, {row.absences} faltas, {row.justified} justificadas
                        </p>
                        {row.absenceStreak >= 3 && (
                          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-destructive">
                            <Warning className="size-4" weight="fill" /> {row.absenceStreak} faltas seguidas
                          </p>
                        )}
                      </div>
                      <p className={cn("font-heading text-4xl", pctColor(row.pct, settings.min_attendance_pct))}>
                        {row.pct !== null ? `${row.pct}%` : "-"}
                      </p>
                      {(low || row.absenceStreak >= 3) && (
                        <Button variant="whatsapp" size="sm" asChild>
                          <a
                            href={whatsappFaltas(row.athlete.phone, row.athlete.full_name.split(" ")[0])}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <WhatsappLogo className="size-5" weight="fill" /> Chamar
                          </a>
                        </Button>
                      )}
                    </li>
                  );
                })}
            </ul>
          )}
        </section>
      )}

      {aba === "presenca" && (
        <section>
          {report.rows.length === 0 || report.trainings.length === 0 ? (
            <EmptyState icon={ChartBar} title="Nada para mostrar" description="Sem chamadas no mês ou sem atletas ativos nessa turma." />
          ) : (
            <>
              <div className="overflow-x-auto rounded-2xl border border-border">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-border bg-secondary">
                      <th className="sticky left-0 bg-secondary px-3 py-3 text-sm">Atleta</th>
                      {report.trainings.map((t) => (
                        <th key={t.id} className="px-2 py-3 text-center text-sm whitespace-nowrap">
                          {formatDate(t.date).slice(0, 5)}
                        </th>
                      ))}
                      <th className="px-3 py-3 text-center text-sm">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.rows.map((row) => (
                      <tr key={row.athlete.id} className="border-b border-border last:border-0">
                        <td className="sticky left-0 bg-background px-3 py-2 font-semibold whitespace-nowrap">
                          {row.athlete.full_name}
                        </td>
                        {report.trainings.map((t) => {
                          const status = row.cells[t.id];
                          return (
                            <td key={t.id} className="px-1.5 py-2 text-center">
                              {status ? (
                                <span className={cn("inline-flex size-8 items-center justify-center rounded-lg text-sm font-bold", STATUS_STYLE[status])}>
                                  {STATUS_LETTER[status]}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </td>
                          );
                        })}
                        <td className={cn("px-3 py-2 text-center font-heading text-2xl", pctColor(row.pct, settings.min_attendance_pct))}>
                          {row.pct !== null ? `${row.pct}%` : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                P = presente, F = faltou, J = justificada. Vermelho: abaixo de {settings.min_attendance_pct}%.
              </p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
