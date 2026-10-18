import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft, ChartPolar, PencilSimple, Plus } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { getAthlete } from "@/lib/data/athletes";
import { listEvaluations, listMeasurements, listTeamLatest, TEAM_WINDOW_DAYS } from "@/lib/data/ficha";
import { getAthletePhotoUrl } from "@/lib/storage/photos";
import { FUNDAMENTOS, POSITION_LABELS, type Position } from "@/lib/ficha/fundamentos";
import {
  delta,
  formatScore,
  groupAverage,
  latestPerMonth,
  shortMonthLabel,
  summarize,
} from "@/lib/ficha/calculo";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { EmptyState } from "@/components/brand/EmptyState";
import { Panel } from "@/components/admin/Panel";
import { Button } from "@/components/ui/button";
import { AthleteTabs } from "@/components/ficha/AthleteTabs";
import { Delta } from "@/components/ficha/Delta";
import { RadarChart, RadarLegend, type RadarSeries } from "@/components/ficha/RadarChart";
import { LineChart } from "@/components/ficha/LineChart";
import { QuerySelect } from "@/components/ficha/QuerySelect";
import { DeleteEvaluationButton } from "@/components/ficha/DeleteEvaluationButton";
import { MeasurementsPanel } from "@/components/ficha/MeasurementsPanel";
import { MONTH_NAMES, categoryNames, formatDate } from "@/lib/utils/format";

const AXES = FUNDAMENTOS.map((f) => ({ key: f.key, label: f.short }));

function monthName(month: string) {
  return `${MONTH_NAMES[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

export default async function FichaTecnicaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const voltar =
    typeof query.voltar === "string" && /^\/admin\/atletas(\?[^#]*)?$/.test(query.voltar) ? query.voltar : "/admin/atletas";
  const showGroup = query.grupo === "1";

  const athlete = await getAthlete(id);
  if (!athlete) notFound();

  const [photoUrl, evaluations, measurements, team] = await Promise.all([
    getAthletePhotoUrl(athlete.photo_path),
    listEvaluations(id),
    listMeasurements(id),
    showGroup ? listTeamLatest({ categoryId: null }) : Promise.resolve([]),
  ]);

  // links que trocam um parâmetro do endereço e mantêm os outros (gráficos, média do time)
  const withParam = (key: string, value: string) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (typeof v === "string") p.set(k, v);
    p.set(key, value);
    return `?${p.toString()}`;
  };
  const measurementsPanel = (
    <MeasurementsPanel
      athleteId={id}
      measurements={measurements}
      chartKey={typeof query.medida === "string" ? query.medida : undefined}
      chartHref={(k) => withParam("medida", k)}
    />
  );

  const newHref = `/admin/atletas/${id}/ficha/nova`;
  const position = athlete.position ? POSITION_LABELS[athlete.position as Position] : null;

  const identity = (
    <div className="flex items-center gap-4">
      <AthleteAvatar name={athlete.full_name} photoUrl={photoUrl} className="size-16 text-xl" />
      <div className="min-w-0">
        <h1 className="text-4xl text-balance md:text-5xl">{athlete.full_name}</h1>
        <p className="text-muted-foreground">{[position, categoryNames(athlete.categories)].filter(Boolean).join(" · ")}</p>
      </div>
    </div>
  );

  const top = (
    <>
      <Link href={voltar} className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Voltar para a lista
      </Link>
      <AthleteTabs athleteId={id} active="ficha" voltar={voltar} />
      {identity}
    </>
  );

  if (evaluations.length === 0) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-5">
        {top}
        <EmptyState
          icon={ChartPolar}
          title="Ainda não tem avaliação"
          description="Dê nota de 0 a 10 em cada fundamento. Dá pra fazer no celular, na beira da quadra."
          action={
            <Button asChild className="h-auto min-h-12 max-w-full py-2 whitespace-normal">
              <Link href={newHref}>
                <Plus className="size-5" weight="bold" /> Fazer a primeira avaliação
              </Link>
            </Button>
          }
        />
        {measurementsPanel}
      </div>
    );
  }

  const [latest, previous] = evaluations;
  const now = summarize(latest.scores);
  const before = previous ? summarize(previous.scores) : null;

  const series: RadarSeries[] = [{ kind: "atual", label: `Atual (${formatDate(latest.evaluated_on)})`, values: now.fundamentos }];
  if (before) series.push({ kind: "anterior", label: `Anterior (${formatDate(previous.evaluated_on)})`, values: before.fundamentos });
  const group = showGroup
    ? groupAverage(team.filter((t) => t.evaluation).map((t) => summarize(t.evaluation!.scores)))
    : null;
  if (group) {
    series.push({
      kind: "grupo",
      label: `Média do time (${group.geral.count} ${group.geral.count === 1 ? "atleta" : "atletas"})`,
      values: Object.fromEntries(FUNDAMENTOS.map((f) => [f.key, group[f.key].value])),
    });
  }

  // evolução: a última avaliação de cada mês, do mais antigo ao mais novo
  const monthly = latestPerMonth(evaluations);
  const monthsDesc = [...monthly.keys()];
  const evolutionKey =
    typeof query.evolucao === "string" && (query.evolucao === "geral" || FUNDAMENTOS.some((f) => f.key === query.evolucao))
      ? query.evolucao
      : "geral";
  const evolutionLabel = evolutionKey === "geral" ? "Nota geral" : FUNDAMENTOS.find((f) => f.key === evolutionKey)!.label;
  const evolutionPoints = [...monthsDesc].reverse().map((month) => {
    const s = summarize(monthly.get(month)!.scores);
    return { label: shortMonthLabel(month), value: evolutionKey === "geral" ? s.overall : s.fundamentos[evolutionKey] };
  });

  // comparar meses: padrão = o mês anterior com avaliação contra o mais recente
  const pick = (value: unknown, fallback: string | undefined) =>
    typeof value === "string" && monthly.has(value) ? value : fallback;
  const compareTo = pick(query.ate, monthsDesc[0]);
  const compareFrom = pick(query.de, monthsDesc.find((m) => m !== compareTo));
  const fromSummary = compareFrom ? summarize(monthly.get(compareFrom)!.scores) : null;
  const toSummary = compareTo ? summarize(monthly.get(compareTo)!.scores) : null;
  const monthOptions = monthsDesc.map((m) => ({ value: m, label: monthName(m) }));

  const chipHref = (key: string) => withParam("evolucao", key);
  const groupHref = (() => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (typeof v === "string" && k !== "grupo") p.set(k, v);
    if (!showGroup) p.set("grupo", "1");
    const qs = p.toString();
    return qs ? `?${qs}` : `/admin/atletas/${id}/ficha`;
  })();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      {top}

      <Panel
        title="Última avaliação"
        action={
          <Button size="sm" asChild>
            <Link href={newHref}>
              <Plus className="size-4" weight="bold" /> Nova avaliação
            </Link>
          </Button>
        }
      >
        <p className="-mt-1 text-muted-foreground">
          {formatDate(latest.evaluated_on)}
          {latest.evaluator_name && <> · por {latest.evaluator_name}</>}
          {latest.position && <> · {POSITION_LABELS[latest.position as Position]}</>}
        </p>

        <div className="mt-4 grid gap-6 md:grid-cols-2 md:items-start">
          <div className="flex flex-col items-center gap-3">
            <RadarChart axes={AXES} series={series} />
            <RadarLegend series={series} />
            <Link href={groupHref} scroll={false} className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
              {showGroup ? "Tirar a média do time" : "Comparar com a média do time"}
            </Link>
          </div>

          <div>
            <div className="flex items-end justify-between gap-3 rounded-2xl bg-secondary px-4 py-3">
              <div>
                <p className="font-semibold text-muted-foreground">Nota geral</p>
                {before && <p className="text-sm text-muted-foreground">desde {formatDate(previous.evaluated_on)}</p>}
              </div>
              <p className="flex items-baseline gap-3">
                <span className="font-heading text-6xl leading-none tabular-nums">{formatScore(now.overall)}</span>
                {before && <Delta value={delta(now.overall, before.overall)} className="text-lg" />}
              </p>
            </div>

            <ul className="mt-2 divide-y divide-border">
              {FUNDAMENTOS.map((f) => {
                const value = now.fundamentos[f.key];
                return (
                  <li key={f.key} className="flex items-center gap-3 py-2.5">
                    {/* nome completo só quando a coluna é larga: no celular e ao lado do radar fica o curto */}
                    <span className="min-w-0 flex-1 font-semibold">
                      <span className="sm:max-md:hidden xl:hidden">{f.short}</span>
                      <span className="hidden sm:max-md:inline xl:inline">{f.label}</span>
                    </span>
                    {value === null ? (
                      <span className="text-sm text-muted-foreground">não avaliado</span>
                    ) : (
                      <span className="font-heading text-3xl leading-none tabular-nums">{formatScore(value)}</span>
                    )}
                    <span className="w-12 text-right">
                      {before && <Delta value={delta(value, before.fundamentos[f.key])} />}
                    </span>
                    {group && (
                      <span className="w-10 text-right text-sm text-gold-text sm:w-14" title="Média do time">
                        <span className="sr-only">média do time </span>
                        {formatScore(group[f.key].value)}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {latest.notes && (
          <div className="mt-4 rounded-2xl bg-secondary px-4 py-3">
            <p className="font-semibold">Observações</p>
            <p className="mt-1 max-w-prose whitespace-pre-line text-pretty">{latest.notes}</p>
          </div>
        )}
      </Panel>

      {measurementsPanel}

      <Panel title="Evolução das notas">
        {monthsDesc.length < 2 ? (
          <p className="text-muted-foreground">A evolução aparece quando tiver avaliação em pelo menos dois meses diferentes.</p>
        ) : (
          <>
            <nav aria-label="Escolher a nota do gráfico" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {[{ key: "geral", label: "Geral" }, ...FUNDAMENTOS.map((f) => ({ key: f.key, label: f.short }))].map((c) => (
                <Link
                  key={c.key}
                  href={chipHref(c.key)}
                  scroll={false}
                  aria-current={evolutionKey === c.key ? "true" : undefined}
                  className={cn(
                    "flex h-10 shrink-0 items-center rounded-pill border px-4 text-sm font-bold transition-colors duration-150",
                    evolutionKey === c.key
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  {c.label}
                </Link>
              ))}
            </nav>
            <p className="mt-2 font-semibold">{evolutionLabel}</p>
            <LineChart points={evolutionPoints} label={evolutionLabel} />
            <p className="mt-1 text-sm text-muted-foreground">Vale a última avaliação de cada mês.</p>
          </>
        )}
      </Panel>

      {monthsDesc.length >= 2 && compareFrom && compareTo && fromSummary && toSummary && (
        <Panel title="Comparar meses">
          <div className="flex flex-wrap items-center gap-2">
            <QuerySelect param="de" value={compareFrom} options={monthOptions} label="Mês de antes" className="w-full sm:w-56" />
            <span className="px-1 font-semibold text-muted-foreground">com</span>
            <QuerySelect param="ate" value={compareTo} options={monthOptions} label="Mês de depois" className="w-full sm:w-56" />
          </div>
          <table className="mt-4 w-full text-left">
            <caption className="sr-only">
              Notas de {monthName(compareFrom)} e {monthName(compareTo)}
            </caption>
            <thead>
              <tr className="text-sm text-muted-foreground">
                <th scope="col" className="pb-2 font-semibold">Fundamento</th>
                <th scope="col" className="pb-2 pl-2 text-right sm:pl-3 font-semibold">{shortMonthLabel(compareFrom)}</th>
                <th scope="col" className="pb-2 pl-2 text-right sm:pl-3 font-semibold">{shortMonthLabel(compareTo)}</th>
                <th scope="col" className="w-14 pb-2 pl-2 text-right font-semibold sm:w-16 sm:pl-3">
                  <span className="sr-only">Variação</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border tabular-nums">
              {[{ key: "geral", label: "Nota geral", short: "Geral" }, ...FUNDAMENTOS].map((f) => {
                const a = f.key === "geral" ? fromSummary.overall : fromSummary.fundamentos[f.key];
                const b = f.key === "geral" ? toSummary.overall : toSummary.fundamentos[f.key];
                return (
                  <tr key={f.key} className={cn(f.key === "geral" && "font-bold")}>
                    <th scope="row" className="py-2.5 pr-1 font-semibold">
                      {/* no celular o nome curto, para as quatro colunas caberem */}
                      <span className="sm:hidden">{f.short}</span>
                      <span className="hidden sm:inline">{f.label}</span>
                    </th>
                    <td className="py-2.5 pl-2 text-right sm:pl-3">{formatScore(a)}</td>
                    <td className="py-2.5 pl-2 text-right sm:pl-3">{formatScore(b)}</td>
                    <td className="py-2.5 pl-2 text-right sm:pl-3">
                      <Delta value={delta(b, a)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      )}

      <Panel title="Histórico">
        <ul className="divide-y divide-border">
          {evaluations.map((e) => {
            const s = summarize(e.scores);
            const dateLabel = formatDate(e.evaluated_on);
            return (
              <li key={e.id} className="flex items-center gap-3 py-3">
                <span className="font-heading w-14 text-3xl leading-none tabular-nums">{formatScore(s.overall)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{dateLabel}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {[e.evaluator_name && `por ${e.evaluator_name}`, e.position && POSITION_LABELS[e.position as Position]]
                      .filter(Boolean)
                      .join(" · ") || "sem avaliador"}
                  </span>
                </span>
                <Button variant="outline" size="sm" className="max-sm:size-10 max-sm:px-0" asChild>
                  <Link href={`/admin/atletas/${id}/ficha/${e.id}/editar`} aria-label={`Editar avaliação de ${dateLabel}`}>
                    <PencilSimple className="size-4" /> <span className="hidden sm:inline">Editar</span>
                  </Link>
                </Button>
                <DeleteEvaluationButton athleteId={id} evaluationId={e.id} dateLabel={dateLabel} />
              </li>
            );
          })}
        </ul>
      </Panel>

      <p className="text-sm text-muted-foreground">
        Só a comissão vê a ficha técnica. A média do time usa a última avaliação de cada atleta ativo dos últimos {TEAM_WINDOW_DAYS} dias.
      </p>
    </div>
  );
}
