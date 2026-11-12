import Link from "next/link";
import { CalendarCheck, CalendarDots, CaretLeft, CaretRight, ChartBar, ClockCounterClockwise, PencilSimpleLine, UsersThree, WhatsappLogo, Warning } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { getMonthlyAttendanceReport } from "@/lib/data/attendance-report";
import { listTrainingsPage, listTrainingsWithCounts } from "@/lib/data/trainings";
import { listCategories } from "@/lib/data/categories";
import { listPastEventsPage } from "@/lib/data/events";
import { EventRow } from "@/components/admin/EventRow";
import { getSettings } from "@/lib/data/settings";
import { MonthNav } from "@/components/admin/MonthNav";
import { PageHeader } from "@/components/admin/PageHeader";
import { TurmaFilter } from "@/components/admin/TurmaFilter";
import { DeleteTrainingButton } from "@/components/admin/DeleteTrainingButton";
import { DownloadMenu } from "@/components/admin/DownloadMenu";
import { EmptyState } from "@/components/brand/EmptyState";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { Button } from "@/components/ui/button";
import { whatsappFaltas } from "@/lib/utils/whatsapp";
import { MONTH_NAMES, WEEKDAY_NAMES, formatDate, todayInSaoPaulo } from "@/lib/utils/format";

const TABS = [
  { value: "treinos", label: "Treinos", icon: CalendarCheck },
  { value: "atletas", label: "Atletas", icon: UsersThree },
  { value: "presenca", label: "Tabela P/F/J", icon: ChartBar },
  { value: "historico", label: "Chamadas antigas", icon: ClockCounterClockwise },
  { value: "eventos", label: "Eventos antigos", icon: CalendarDots },
] as const;

const HISTORY_PAGE_SIZE = 15;
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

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

  const histFrom = isDate(params.de) ? params.de : undefined;
  const histTo = isDate(params.ate) ? params.ate : undefined;
  const histPage = Math.max(1, Number.parseInt(typeof params.pagina === "string" ? params.pagina : "1", 10) || 1);

  const [y, m] = yyyyMm.split("-").map(Number);
  const from = `${yyyyMm}-01`;
  const to = `${yyyyMm}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`;

  const isHistory = aba === "historico";
  const isEvents = aba === "eventos";
  // abas sem mês nem turma: não precisam do relatório de presença
  const noMonth = isHistory || isEvents;
  const today = todayInSaoPaulo();
  const [categories, settings, report, trainings, history, pastEvents] = await Promise.all([
    listCategories(),
    getSettings(),
    noMonth ? Promise.resolve({ trainings: [], rows: [] } as Awaited<ReturnType<typeof getMonthlyAttendanceReport>>) : getMonthlyAttendanceReport(yyyyMm, categoryId),
    noMonth ? Promise.resolve([]) : listTrainingsWithCounts({ from, to, categoryId }),
    isHistory
      ? listTrainingsPage({ from: histFrom, to: histTo, categoryId, page: histPage, pageSize: HISTORY_PAGE_SIZE })
      : Promise.resolve({ items: [], total: 0 }),
    isEvents ? listPastEventsPage(today, histPage, HISTORY_PAGE_SIZE) : Promise.resolve({ items: [], total: 0 }),
  ]);

  const keep = { categoria: categoryId ?? undefined };
  const tabHref = (value: string) => {
    const p = new URLSearchParams({ aba: value, mes: yyyyMm });
    if (categoryId) p.set("categoria", categoryId);
    return `/admin/relatorios?${p.toString()}`;
  };
  const doneTrainings = trainings.filter((t) => t.closed_at && t.counts.presente + t.counts.faltou + t.counts.justificada > 0);
  const avgPct = (() => {
    const values = report.rows.map((r) => r.pct).filter((p): p is number => p !== null);
    return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null;
  })();
  const exportHref = `/admin/exportar/presenca?mes=${yyyyMm}${categoryId ? `&categoria=${categoryId}` : ""}`;

  const historyParams = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams({ aba: "historico" });
    if (categoryId) p.set("categoria", categoryId);
    if (histFrom) p.set("de", histFrom);
    if (histTo) p.set("ate", histTo);
    for (const [k, v] of Object.entries(extra)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    return `/admin/relatorios?${p.toString()}`;
  };
  const historyPages = Math.max(1, Math.ceil(history.total / HISTORY_PAGE_SIZE));
  const categoryName = categories.find((c) => c.id === categoryId)?.name;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Relatórios"
        description={
          isEvents
            ? "Amistosos, jogos e eventos que já passaram. Saem da Agenda sozinhos no dia seguinte."
            : isHistory
            ? "Consulte, confira e edite chamadas de qualquer época."
            : `${MONTH_NAMES[m - 1]} de ${y} · ${categoryName ?? "todas as turmas"}`
        }
      />

      {isEvents ? null : isHistory ? (
        <form method="get" className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4">
          <input type="hidden" name="aba" value="historico" />
          {categoryId && <input type="hidden" name="categoria" value={categoryId} />}
          <div className="flex min-w-40 flex-1 flex-col gap-1.5">
            <label htmlFor="hist-de" className="text-sm font-medium">De</label>
            <input id="hist-de" type="date" name="de" defaultValue={histFrom} max={histTo} className="h-10 rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
          </div>
          <div className="flex min-w-40 flex-1 flex-col gap-1.5">
            <label htmlFor="hist-ate" className="text-sm font-medium">Até</label>
            <input id="hist-ate" type="date" name="ate" defaultValue={histTo} min={histFrom} className="h-10 rounded-md border border-input bg-background px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
          </div>
          <div className="flex min-w-56 flex-1 flex-col gap-1.5">
            <span className="text-sm font-medium">Turma</span>
            <TurmaFilter categories={categories} className="w-full" />
          </div>
          <div className="flex gap-2">
            <Button type="submit">Filtrar</Button>
            {(histFrom || histTo || categoryId) && (
              <Button asChild variant="outline">
                <Link href="/admin/relatorios?aba=historico">Limpar</Link>
              </Button>
            )}
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="md:w-[26rem]">
            <MonthNav yyyyMm={yyyyMm} basePath="/admin/relatorios" extra={{ aba, ...keep }} />
          </div>
          <TurmaFilter categories={categories} />
          <div className="md:ml-auto">
            <DownloadMenu baseHref={exportHref} label="Baixar presença" />
          </div>
        </div>
      )}

      {/* no celular as abas quebram em duas linhas (antes rolavam de lado e a escolhida ficava fora da tela) */}
      <div className="grid grid-cols-2 gap-1 rounded-3xl bg-secondary p-1.5 sm:flex sm:rounded-full" role="tablist" aria-label="Tipo de relatório">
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
                "flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-semibold whitespace-nowrap transition-[background-color,color] duration-150 last:col-span-2 sm:gap-2 sm:px-4 sm:text-base",
                active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="hidden size-5 shrink-0 min-[400px]:block" weight={active ? "fill" : "regular"} />
              {tab.label}
            </Link>
          );
        })}
      </div>

      {!noMonth && (
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-secondary py-4">
          <p className="font-heading text-3xl leading-none">{doneTrainings.length}</p>
          <p className="mt-1 text-sm font-semibold text-muted-foreground">chamadas feitas</p>
        </div>
        <div className="rounded-2xl bg-secondary py-4">
          <p className={cn("font-heading text-3xl leading-none", pctColor(avgPct, settings.min_attendance_pct))}>
            {avgPct !== null ? `${avgPct}%` : "-"}
          </p>
          <p className="mt-1 text-sm font-semibold text-muted-foreground">presença média</p>
        </div>
        <div className="rounded-2xl bg-secondary py-4">
          <p className="font-heading text-3xl leading-none">{report.rows.length}</p>
          <p className="mt-1 text-sm font-semibold text-muted-foreground">atletas ativos</p>
        </div>
      </div>
      )}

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
                        <p className="font-heading text-2xl leading-none">{String(td).padStart(2, "0")}</p>
                        <p className="text-xs font-semibold text-muted-foreground">{weekday.slice(0, 3).toUpperCase()}</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base leading-tight font-bold">{t.categories?.name ?? "Todas as turmas"}</p>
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
                      <p className={cn("font-heading text-2xl", pctColor(pct, settings.min_attendance_pct))}>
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
                        <Link href={`/admin/atletas/${row.athlete.id}`} className="text-base leading-tight font-bold hover:underline">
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
                      <p className={cn("font-heading text-2xl", pctColor(row.pct, settings.min_attendance_pct))}>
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
              <div className="max-h-[70dvh] overflow-auto rounded-2xl border border-border bg-card">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-border">
                      <th scope="col" className="sticky top-0 left-0 z-30 bg-secondary px-3 py-3 text-sm">Atleta</th>
                      {report.trainings.map((t) => (
                        <th key={t.id} scope="col" className="sticky top-0 z-20 bg-secondary px-2 py-3 text-center text-sm whitespace-nowrap">
                          {formatDate(t.date).slice(0, 5)}
                        </th>
                      ))}
                      <th scope="col" className="sticky top-0 z-20 bg-secondary px-3 py-3 text-center text-sm">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.rows.map((row) => (
                      <tr key={row.athlete.id} className="border-b border-border last:border-0">
                        <th scope="row" className="sticky left-0 z-10 bg-card px-3 py-2 text-left font-semibold whitespace-nowrap">
                          {row.athlete.full_name}
                        </th>
                        {report.trainings.map((t) => {
                          const status = row.cells[t.id];
                          return (
                            <td key={t.id} className="px-1.5 py-2 text-center">
                              {status ? (
                                <span className={cn("inline-flex size-8 items-center justify-center rounded-lg text-sm font-bold", STATUS_STYLE[status])}>
                                  {STATUS_LETTER[status]}
                                </span>
                              ) : (
                                <span className="text-muted-foreground" title="Sem registro nesse dia" aria-label="Sem registro">-</span>
                              )}
                            </td>
                          );
                        })}
                        <td className={cn("px-3 py-2 text-center font-heading text-xl", pctColor(row.pct, settings.min_attendance_pct))}>
                          {row.pct !== null ? `${row.pct}%` : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground" aria-label="Legenda">
                <li className="flex items-center gap-1.5"><span className={cn("inline-flex size-6 items-center justify-center rounded-md text-xs font-bold", STATUS_STYLE.presente)}>P</span> presente</li>
                <li className="flex items-center gap-1.5"><span className={cn("inline-flex size-6 items-center justify-center rounded-md text-xs font-bold", STATUS_STYLE.faltou)}>F</span> faltou</li>
                <li className="flex items-center gap-1.5"><span className={cn("inline-flex size-6 items-center justify-center rounded-md text-xs font-bold", STATUS_STYLE.justificada)}>J</span> justificada</li>
                <li className="flex items-center gap-1.5"><span className="inline-flex size-6 items-center justify-center font-bold">-</span> sem registro</li>
                <li>Percentual vermelho: abaixo de {settings.min_attendance_pct}%.</li>
              </ul>
            </>
          )}
        </section>
      )}

      {aba === "historico" && (
        <section>
          {history.items.length === 0 ? (
            <EmptyState
              icon={ClockCounterClockwise}
              title={history.total === 0 && (histFrom || histTo || categoryId) ? "Nenhuma chamada com esses filtros" : histPage > 1 ? "Essa página não existe" : "Nenhuma chamada registrada"}
              description={histPage > 1 ? "Volte para o começo da lista." : "Quando você abrir a chamada de um treino, ela aparece aqui."}
              action={
                histPage > 1 || histFrom || histTo || categoryId ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href="/admin/relatorios?aba=historico">Ver todas</Link>
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <p className="mb-2 text-sm font-semibold text-muted-foreground" aria-live="polite">
                {(histPage - 1) * HISTORY_PAGE_SIZE + 1} a {(histPage - 1) * HISTORY_PAGE_SIZE + history.items.length} de {history.total} chamadas
              </p>
              <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
                {history.items.map((t) => {
                  const total = t.counts.presente + t.counts.faltou + t.counts.justificada;
                  const [ty, tm, td] = t.date.split("-").map(Number);
                  const weekday = WEEKDAY_NAMES[new Date(Date.UTC(ty, tm - 1, td)).getUTCDay()];
                  return (
                    <li key={t.id} className="flex items-center gap-1">
                      <Link
                        href={`/admin/chamada/${t.id}`}
                        className="flex min-w-0 flex-1 items-center gap-4 py-3.5 outline-none transition-colors duration-150 focus-visible:bg-secondary/60 [@media(hover:hover)]:hover:bg-secondary/40"
                      >
                        <div className="w-16 shrink-0 text-center">
                          <p className="font-heading text-xl leading-none">
                            {String(td).padStart(2, "0")}/{String(tm).padStart(2, "0")}
                          </p>
                          <p className="text-xs font-semibold text-muted-foreground">
                            {weekday.slice(0, 3).toUpperCase()} {ty}
                          </p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-base leading-tight font-bold">{t.categories?.name ?? "Todas as turmas"}</p>
                          <p className="truncate text-sm text-muted-foreground">
                            {t.coach?.full_name ? `Técnico: ${t.coach.full_name}` : "Sem técnico marcado"}
                          </p>
                          {t.closed_at ? (
                            <p className="mt-0.5 text-sm text-muted-foreground">
                              Feita: {t.counts.presente} presentes, {t.counts.faltou} faltas
                              {t.counts.justificada > 0 ? `, ${t.counts.justificada} justificadas` : ""}
                            </p>
                          ) : (
                            <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-gold-text">
                              <PencilSimpleLine className="size-4" weight="fill" /> Em andamento
                              {total > 0 ? `, ${total} presenças salvas (ainda não contam nos relatórios)` : ", sem presenças salvas"}
                            </p>
                          )}
                        </div>
                        <span className="hidden shrink-0 text-sm font-semibold text-primary sm:inline">Ver e editar</span>
                        <CaretRight className="size-5 shrink-0 text-muted-foreground" weight="bold" />
                      </Link>
                      <DeleteTrainingButton
                        id={t.id}
                        turma={t.categories?.name ?? "Todas as turmas"}
                        dateLabel={`${String(td).padStart(2, "0")}/${String(tm).padStart(2, "0")}/${ty}`}
                        presences={total}
                      />
                    </li>
                  );
                })}
              </ul>

              {historyPages > 1 && (
                <nav aria-label="Páginas" className="mt-4 flex items-center justify-between gap-3">
                  {histPage > 1 ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={historyParams({ pagina: histPage - 1 > 1 ? String(histPage - 1) : undefined })}>
                        <CaretLeft className="size-4" weight="bold" /> Mais recentes
                      </Link>
                    </Button>
                  ) : (
                    <span />
                  )}
                  <span className="text-sm font-semibold text-muted-foreground">
                    Página {histPage} de {historyPages}
                  </span>
                  {histPage < historyPages ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={historyParams({ pagina: String(histPage + 1) })}>
                        Mais antigas <CaretRight className="size-4" weight="bold" />
                      </Link>
                    </Button>
                  ) : (
                    <span />
                  )}
                </nav>
              )}
            </>
          )}
        </section>
      )}
      {isEvents && (
        <section>
          {pastEvents.items.length === 0 ? (
            <EmptyState
              icon={CalendarDots}
              title={histPage > 1 ? "Essa página não existe" : "Nenhum evento antigo"}
              description={histPage > 1 ? "Volte para o começo da lista." : "Quando a data de um evento da Agenda passar, ele aparece aqui."}
              action={
                histPage > 1 ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href="/admin/relatorios?aba=eventos">Ver todos</Link>
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <p className="mb-2 text-sm font-semibold text-muted-foreground" aria-live="polite">
                {(histPage - 1) * HISTORY_PAGE_SIZE + 1} a {(histPage - 1) * HISTORY_PAGE_SIZE + pastEvents.items.length} de {pastEvents.total}{" "}
                {pastEvents.total === 1 ? "evento" : "eventos"}
              </p>
              <ul className="divide-y divide-border rounded-2xl border border-border bg-card p-4">
                {pastEvents.items.map((event) => (
                  <EventRow key={event.id} event={event} today={today} past />
                ))}
              </ul>
              {pastEvents.total > HISTORY_PAGE_SIZE && (
                <nav aria-label="Páginas" className="mt-4 flex items-center justify-between gap-3">
                  {histPage > 1 ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={histPage - 1 > 1 ? `/admin/relatorios?aba=eventos&pagina=${histPage - 1}` : "/admin/relatorios?aba=eventos"}>
                        <CaretLeft className="size-4" weight="bold" /> Mais recentes
                      </Link>
                    </Button>
                  ) : (
                    <span />
                  )}
                  <span className="text-sm font-semibold text-muted-foreground">
                    Página {histPage} de {Math.ceil(pastEvents.total / HISTORY_PAGE_SIZE)}
                  </span>
                  {histPage * HISTORY_PAGE_SIZE < pastEvents.total ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/admin/relatorios?aba=eventos&pagina=${histPage + 1}`}>
                        Mais antigos <CaretRight className="size-4" weight="bold" />
                      </Link>
                    </Button>
                  ) : (
                    <span />
                  )}
                </nav>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
