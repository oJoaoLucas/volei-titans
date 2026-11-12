import Link from "next/link";
import { CalendarCheck, CaretRight, CheckCircle, ChartBar, Circle, ClockCounterClockwise, PencilSimpleLine, Users } from "@phosphor-icons/react/dist/ssr";
import { listCategories } from "@/lib/data/categories";
import { countActiveAthletesByCategory } from "@/lib/data/athletes";
import { listOpenTrainings, listTrainingsPage, listTrainingsWithCounts } from "@/lib/data/trainings";
import { OpenTrainings } from "@/components/admin/OpenTrainings";
import { MonthCalendar } from "@/components/admin/MonthCalendar";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/brand/EmptyState";
import { startChamadaAction } from "./actions";
import { WEEKDAY_NAMES, todayInSaoPaulo } from "@/lib/utils/format";
import type { Category } from "@/lib/types";

function isValidDate(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
}

function longDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return { weekday, label: `${WEEKDAY_NAMES[weekday]}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}` };
}

export default async function ChamadaPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const today = todayInSaoPaulo();
  const selected = isValidDate(params.data) ? params.data : today;
  const [y, m] = selected.split("-").map(Number);
  const monthStart = `${y}-${String(m).padStart(2, "0")}-01`;
  const monthEnd = `${y}-${String(m).padStart(2, "0")}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`;

  const [categories, athleteCounts, monthTrainings, openTrainings, recent] = await Promise.all([
    listCategories({ onlyActive: true }),
    countActiveAthletesByCategory(),
    listTrainingsWithCounts({ from: monthStart, to: monthEnd }),
    listOpenTrainings(),
    // atalho para as chamadas antigas: as últimas feitas, de qualquer turma
    listTrainingsPage({ onlyClosed: true, page: 1, pageSize: 6 }),
  ]);

  const marks: Record<string, number> = {};
  for (const t of monthTrainings) {
    // só a chamada fechada marca o dia no calendário
    if (t.closed_at) marks[t.date] = (marks[t.date] ?? 0) + 1;
  }

  const { weekday, label } = longDate(selected);
  const dayTrainings = monthTrainings.filter((t) => t.date === selected);
  const scheduled = categories.filter((c) => c.training_days.includes(weekday));
  const others = categories.filter((c) => !c.training_days.includes(weekday));

  // três situações, sempre com texto: não iniciada, em andamento (aberta, ainda não fechada) e concluída (fechada)
  function TurmaRow({ category }: { category: Category }) {
    const training = dayTrainings.find((t) => t.category_id === category.id);
    const total = training ? training.counts.presente + training.counts.faltou + training.counts.justificada : 0;
    const state = !training ? "nao_iniciada" : training.closed_at ? "concluida" : "aberta";

    return (
      <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0">
        <div className="min-w-0 flex-1 basis-56">
          <p className="text-base leading-tight font-bold">{category.name}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {athleteCounts[category.id] ?? 0} atletas ativos
            {category.training_time ? ` · ${category.training_time.slice(0, 5)}` : ""}
          </p>
          {state === "concluida" && training && (
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-success">
              <CheckCircle className="size-4 shrink-0" weight="fill" />
              Concluída: {training.counts.presente} presentes, {training.counts.faltou} faltas
              {training.counts.justificada > 0 ? `, ${training.counts.justificada} justificadas` : ""}
            </p>
          )}
          {state === "aberta" && (
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-gold-text">
              <PencilSimpleLine className="size-4 shrink-0" weight="fill" />
              Em andamento{total > 0 ? `: ${training?.counts.presente ?? 0} presentes, ${training?.counts.faltou ?? 0} faltas salvas` : ", sem presenças salvas"}
            </p>
          )}
          {state === "nao_iniciada" && (
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
              <Circle className="size-4 shrink-0" />
              Não iniciada
            </p>
          )}
        </div>
        {state === "concluida" && training ? (
          <Button asChild variant="outline">
            <Link href={`/admin/chamada/${training.id}`}>
              Ver chamada <CaretRight className="size-4" weight="bold" />
            </Link>
          </Button>
        ) : state === "aberta" && training ? (
          <Button asChild variant="gold">
            <Link href={`/admin/chamada/${training.id}`}>
              <CalendarCheck className="size-5" weight="bold" /> Continuar chamada
            </Link>
          </Button>
        ) : (
          <form action={startChamadaAction.bind(null, selected, category.id)}>
            <Button type="submit" variant="gold">
              <CalendarCheck className="size-5" weight="bold" /> Fazer chamada
            </Button>
          </form>
        )}
      </li>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Chamada"
        description="Escolha o dia no calendário e depois a turma."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/relatorios?aba=historico">
                <ClockCounterClockwise className="size-5" weight="duotone" /> Chamadas antigas
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/relatorios">
                <ChartBar className="size-5" weight="duotone" /> Relatórios
              </Link>
            </Button>
          </div>
        }
      />

      <OpenTrainings trainings={openTrainings} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <MonthCalendar selected={selected} today={today} marks={marks} basePath="/admin/chamada" />

        <Panel
          title={
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {label}
              {selected === today && (
                <span className="rounded-full bg-gold px-2.5 py-0.5 font-sans text-sm font-bold text-gold-foreground">Hoje</span>
              )}
            </span>
          }
        >
          {categories.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={Users}
                title="Nenhuma turma cadastrada"
                description="Cadastre as turmas em Gestão > Turmas para começar."
              />
            </div>
          ) : (
            <>
              <h3 className="text-xl font-bold text-muted-foreground">Turmas desse dia</h3>
              {scheduled.length > 0 ? (
                <ul className="mt-3 divide-y divide-border">
                  {scheduled.map((c) => (
                    <TurmaRow key={c.id} category={c} />
                  ))}
                </ul>
              ) : (
                <p className="mt-2 rounded-2xl bg-secondary px-4 py-3 text-muted-foreground">
                  Nenhuma turma treina {WEEKDAY_NAMES[weekday].toLowerCase()}. Se teve treino mesmo assim, abra a
                  chamada de uma turma abaixo.
                </p>
              )}

              {others.length > 0 && (
                <details className="group mt-4 rounded-2xl border border-border">
                  <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between px-4 font-semibold">
                    Fazer chamada de outra turma
                    <CaretRight className="size-5 transition-transform group-open:rotate-90" weight="bold" />
                  </summary>
                  <ul className="divide-y divide-border px-4">
                    {others.map((c) => (
                      <TurmaRow key={c.id} category={c} />
                    ))}
                  </ul>
                </details>
              )}
            </>
          )}
        </Panel>
      </div>

      {recent.items.length > 0 && (
        <Panel title="Últimas chamadas feitas">
          <ul className="divide-y divide-border">
            {recent.items.map((t) => {
              const { label: dayLabel } = longDate(t.date);
              return (
                <li key={t.id}>
                  <Link
                    href={`/admin/chamada/${t.id}`}
                    className="flex items-center gap-3 py-3 outline-none transition-colors duration-150 focus-visible:bg-secondary/60 [@media(hover:hover)]:hover:bg-secondary/40"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{t.categories?.name ?? "Todas as turmas"}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        {dayLabel}/{t.date.slice(0, 4)} · {t.counts.presente} presentes, {t.counts.faltou} faltas
                        {t.counts.justificada > 0 ? `, ${t.counts.justificada} justificadas` : ""}
                      </p>
                    </div>
                    <CaretRight className="size-5 shrink-0 text-muted-foreground" weight="bold" />
                  </Link>
                </li>
              );
            })}
          </ul>
          {recent.total > recent.items.length && (
            <Button asChild variant="outline" className="mt-3 w-full sm:w-auto">
              <Link href="/admin/relatorios?aba=historico">
                <ClockCounterClockwise className="size-5" /> Ver todas as {recent.total} chamadas
              </Link>
            </Button>
          )}
        </Panel>
      )}
    </div>
  );
}
