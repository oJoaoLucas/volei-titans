import Link from "next/link";
import {
  Cake,
  CalendarCheck,
  CaretRight,
  CheckCircle,
  HandWaving,
  Tray,
  Warning,
  WhatsappLogo,
} from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { getDashboardData } from "@/lib/data/dashboard";
import { Button } from "@/components/ui/button";
import { Donut } from "@/components/admin/Donut";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { Logo } from "@/components/brand/Logo";
import { OpenTrainings } from "@/components/admin/OpenTrainings";
import { Panel } from "@/components/admin/Panel";
import { TeamBoard } from "@/components/admin/TeamBoard";
import { formatCurrency, MONTH_NAMES, WEEKDAY_NAMES } from "@/lib/utils/format";
import { getSession } from "@/lib/auth/session";
import { ROLE_LABEL, seesMoney, seesTeam } from "@/lib/auth/roles";
import { whatsappAniversario, whatsappCobranca, whatsappFaltas } from "@/lib/utils/whatsapp";

export default async function AdminHomePage({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const params = await searchParams;
  const session = await getSession();
  const role = session?.role ?? "comissao";
  // o que cada login vê no Início (ver src/lib/auth/roles.ts)
  const money = seesMoney(role);
  const team = seesTeam(role);
  const data = await getDashboardData();
  const [, m, d] = data.today.split("-").map(Number);
  const monthLabel = MONTH_NAMES[m - 1];
  const { received, pending, overdue } = data.feesSummary;
  const overdueTotal = overdue.reduce((sum, f) => sum + Number(f.amount), 0);
  const pendingNotOverdue = Math.max(pending - overdueTotal, 0);
  const hasAttention = (team && (data.pendingCount > 0 || data.newTrialCount > 0 || data.athletesOnAlert.length > 0)) || (money && overdue.length > 0);

  const feesCount = data.feesSummary.all.length;
  const monthLower = monthLabel.toLowerCase();

  const allTiles = [
    {
      key: "inscricoes",
      href: "/admin/inscricoes",
      label: "Inscrições",
      value: String(data.pendingCount),
      sub: data.pendingCount > 0 ? "esperando aprovação" : "nenhuma pendente",
      highlight: data.pendingCount > 0,
    },
    {
      key: "experimental",
      href: "/admin/experimentais",
      label: "Aula experimental",
      value: String(data.newTrialCount),
      sub: `${data.newTrialCount === 1 ? "nova" : "novas"}, ${data.scheduledTrialCount} ${data.scheduledTrialCount === 1 ? "agendada" : "agendadas"}`,
      highlight: data.newTrialCount > 0,
    },
    {
      key: "mensalidades",
      href: "/admin/mensalidades",
      label: `Recebido em ${monthLower}`,
      value: feesCount > 0 ? formatCurrency(received) : "-",
      sub: feesCount > 0 ? `${formatCurrency(pending)} a receber` : "sem mensalidades lançadas",
      highlight: false,
    },
    {
      key: "presenca",
      href: "/admin/relatorios",
      label: "Presença do mês",
      value: data.avgAttendancePct !== null ? `${data.avgAttendancePct}%` : "-",
      sub: data.avgAttendancePct !== null ? `${data.activeAthleteCount} atletas ativos` : "sem chamada neste mês",
      highlight: false,
    },
  ];
  const tiles = allTiles.filter((t) => (t.key === "mensalidades" ? money : team));

  return (
    <div className="flex flex-col gap-5">
      {params["sem-acesso"] && (
        <p role="status" className="rounded-xl bg-gold/20 px-3.5 py-2.5 text-sm font-semibold text-gold-text">
          O login {ROLE_LABEL[role]} não tem acesso a essa página.
        </p>
      )}

      {!team && (
        <section className="rounded-3xl bg-header px-5 py-6 text-header-foreground md:px-8 md:py-8">
          <h1 className="text-3xl md:text-4xl">{WEEKDAY_NAMES[data.weekday]}, {d} de {monthLower}</h1>
          <p className="mt-2 text-base text-header-foreground/85">Financeiro do Titans</p>
        </section>
      )}

      {/* Abertura: o que fazer hoje */}
      {team && (<section className="relative overflow-hidden rounded-3xl bg-header px-5 py-6 text-header-foreground md:px-8 md:py-8">
        <div className="pointer-events-none absolute -right-6 -bottom-8 opacity-90 md:right-6 md:bottom-auto md:top-1/2 md:-translate-y-1/2">
          <Logo size={190} className="drop-shadow-2xl" />
        </div>
        <div className="relative max-w-md">
          <h1 className="text-3xl md:text-4xl">
            {WEEKDAY_NAMES[data.weekday]}, {d} de {monthLower}
          </h1>

          {data.todayCategories.length > 0 ? (
            <>
              <p className="mt-3 font-semibold text-header-foreground/80">Treinam hoje</p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {data.todayCategories.map((c) => {
                  const done = data.doneToday.has(c.id);
                  return (
                    <li key={c.id} className="flex items-center gap-2 text-base font-semibold">
                      {done ? (
                        <CheckCircle className="size-5 text-gold" weight="fill" />
                      ) : (
                        <CalendarCheck className="size-5 text-header-foreground/60" />
                      )}
                      {c.name}
                      {done ? (
                        <span className="text-sm font-medium text-header-foreground/70">chamada feita</span>
                      ) : (
                        data.inProgressToday.has(c.id) && (
                          <span className="text-sm font-medium text-gold">em andamento</span>
                        )
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="mt-3 max-w-xs text-base text-header-foreground/85">Nenhuma turma treina hoje.</p>
          )}

          <Button asChild variant="gold" size="lg" className="mt-5 w-full max-w-xs">
            <Link href={`/admin/chamada?data=${data.today}`}>
              <CalendarCheck className="size-6" weight="bold" /> Fazer chamada
            </Link>
          </Button>
        </div>
      </section>)}

      {/* Chamadas abertas e ainda não fechadas, de qualquer dia */}
      {team && <OpenTrainings trainings={data.openTrainings} />}

      {/* Indicadores: cada um abre a lista correspondente */}
      <ul className={cn("grid grid-cols-2 gap-3", tiles.length >= 4 && "lg:grid-cols-4", tiles.length === 3 && "lg:grid-cols-3")}>
        {tiles.map((tile) => (
          <li key={tile.key}>
            <Link
              href={tile.href}
              className={cn(
                "flex h-full flex-col gap-0.5 rounded-2xl border p-4 transition-[transform,background-color,border-color] duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98] [@media(hover:hover)]:hover:border-primary/50",
                tile.highlight ? "border-gold bg-gold/15" : "border-border bg-card"
              )}
            >
              <span className="text-sm font-semibold text-muted-foreground">{tile.label}</span>
              <span className="font-heading text-2xl leading-none">{tile.value}</span>
              <span className="text-sm leading-snug text-muted-foreground">{tile.sub}</span>
            </Link>
          </li>
        ))}
      </ul>

      {team && <TeamBoard notices={data.notices} events={data.events} today={data.today} />}

      {/* Precisa de atenção */}
      {hasAttention && (
        <Panel title="Precisa de atenção">
          <ul className="divide-y divide-border">
            {team && data.pendingCount > 0 && (
              <li>
                <Link href="/admin/inscricoes" className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                  <span className="flex size-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                    <Tray className="size-6" weight="fill" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-base leading-tight font-bold">
                      {data.pendingCount} {data.pendingCount === 1 ? "inscrição esperando" : "inscrições esperando"}
                    </span>
                    <span className="text-sm text-muted-foreground">Toque para aprovar ou recusar</span>
                  </span>
                  <CaretRight className="size-5 text-muted-foreground" weight="bold" />
                </Link>
              </li>
            )}
            {team && data.newTrialCount > 0 && (
              <li>
                <Link href="/admin/experimentais" className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                  <span className="flex size-10 items-center justify-center rounded-2xl bg-header text-header-foreground">
                    <HandWaving className="size-6" weight="fill" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-base leading-tight font-bold">
                      {data.newTrialCount} {data.newTrialCount === 1 ? "aula experimental esperando" : "aulas experimentais esperando"}
                    </span>
                    <span className="text-sm text-muted-foreground">Toque para chamar e agendar</span>
                  </span>
                  <CaretRight className="size-5 text-muted-foreground" weight="bold" />
                </Link>
              </li>
            )}
            {money && overdue.slice(0, 5).map((fee) => {
              const athlete = fee.athletes;
              if (!athlete) return null;
              return (
                <li key={fee.id} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                  <span className="flex size-10 items-center justify-center rounded-2xl bg-destructive text-white">
                    <Warning className="size-6" weight="fill" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-base leading-tight font-bold">{athlete.full_name}</span>
                    <span className="text-sm text-muted-foreground">
                      Mensalidade atrasada, {formatCurrency(fee.amount)}
                    </span>
                  </span>
                  <Button variant="whatsapp" size="sm" asChild>
                    <a
                      href={whatsappCobranca({
                        phone: athlete.phone,
                        firstName: athlete.full_name.split(" ")[0],
                        monthLabel,
                        amount: Number(fee.amount),
                      })}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <WhatsappLogo className="size-5" weight="fill" /> Cobrar
                    </a>
                  </Button>
                </li>
              );
            })}
            {team && data.athletesOnAlert.map((athlete) => (
              <li key={athlete.id} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-gold text-gold-foreground">
                  <Warning className="size-6" weight="fill" />
                </span>
                <span className="flex-1">
                  <span className="block text-base leading-tight font-bold">{athlete.full_name}</span>
                  <span className="text-sm text-muted-foreground">3 faltas seguidas</span>
                </span>
                <Button variant="whatsapp" size="sm" asChild>
                  <a href={whatsappFaltas(athlete.phone, athlete.full_name.split(" ")[0])} target="_blank" rel="noreferrer">
                    <WhatsappLogo className="size-5" weight="fill" /> Chamar
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className={cn("grid gap-5", money && team && "lg:grid-cols-2")}>
        {/* Mensalidades */}
        {money && (<Panel
          title={`Mensalidades de ${monthLower}`}
          action={
            <Link href="/admin/mensalidades" className="-my-2 flex min-h-10 shrink-0 items-center px-1 text-sm font-semibold whitespace-nowrap text-primary">
              Ver tudo
            </Link>
          }
        >
          <div className="flex flex-wrap items-center gap-6">
            <Donut
              className="mx-auto sm:mx-0"
              segments={[
                { value: received, className: "stroke-success" },
                { value: pendingNotOverdue, className: "stroke-gold" },
                { value: overdueTotal, className: "stroke-destructive" },
              ]}
              center={{ value: formatCurrency(received), label: "recebido" }}
            />
            <ul className="flex-1 basis-48 divide-y divide-border">
              {[
                { label: "Recebido", value: received, dot: "bg-success" },
                { label: "A vencer", value: pendingNotOverdue, dot: "bg-gold" },
                { label: "Atrasado", value: overdueTotal, dot: "bg-destructive" },
              ].map((row) => (
                <li key={row.label} className="flex items-center gap-2.5 py-2.5">
                  <span className={cn("size-3 rounded-full", row.dot)} />
                  <span className="flex-1 font-medium">{row.label}</span>
                  <span className="font-bold">{formatCurrency(row.value)}</span>
                </li>
              ))}
            </ul>
          </div>
        </Panel>)}

        {/* Presença por turma */}
        {team && (<Panel
          title="Presença por turma"
          action={
            <Link href="/admin/relatorios" className="-my-2 flex min-h-10 shrink-0 items-center px-1 text-sm font-semibold whitespace-nowrap text-primary">
              Relatórios
            </Link>
          }
        >
          <p className="text-muted-foreground">
            Média geral{" "}
            <span className="font-heading text-xl text-foreground">
              {data.avgAttendancePct !== null ? `${data.avgAttendancePct}%` : "-"}
            </span>{" "}
            em {data.activeAthleteCount} atletas ativos
          </p>
          <ul className="mt-3 flex flex-col gap-3">
            {data.perCategory
              .filter((c) => c.sessions > 0)
              .map(({ category, pct }) => (
                <li key={category.id}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-semibold">{category.name}</span>
                    <span className="font-heading text-xl">{pct !== null ? `${pct}%` : "-"}</span>
                  </div>
                  <div className="mt-1 h-3 overflow-hidden rounded-full bg-secondary">
                    <div
                      className={cn("h-full rounded-full", (pct ?? 0) < 75 ? "bg-gold" : "bg-success")}
                      style={{ width: `${pct ?? 0}%` }}
                    />
                  </div>
                </li>
              ))}
            {data.perCategory.every((c) => c.sessions === 0) && (
              <li className="rounded-xl bg-secondary px-4 py-3 text-muted-foreground">Ainda não teve chamada neste mês.</li>
            )}
          </ul>
        </Panel>)}
      </div>

      {/* Aniversariantes */}
      {team && (data.birthdaysToday.length > 0 || data.birthdaysRest.length > 0) && (
        <Panel
          title={
            <span className="flex items-center gap-2">
              <Cake className="size-7 text-primary" weight="duotone" /> Aniversariantes
            </span>
          }
        >
          <ul className="flex gap-3 overflow-x-auto pb-2">
            {[...data.birthdaysToday.map((a) => ({ a, today: true })), ...data.birthdaysRest.map((a) => ({ a, today: false }))].map(
              ({ a, today }) => (
                <li
                  key={a.id}
                  className={cn(
                    "flex w-40 shrink-0 flex-col items-center gap-2 rounded-3xl p-4 text-center",
                    today ? "bg-gold text-gold-foreground" : "bg-secondary"
                  )}
                >
                  <AthleteAvatar name={a.full_name} className="size-14" />
                  <p className="text-sm leading-tight font-bold">{a.full_name.split(" ").slice(0, 2).join(" ")}</p>
                  <p className="font-heading text-xl leading-none">
                    {today ? "HOJE" : `${a.birth_date.slice(8, 10)}/${a.birth_date.slice(5, 7)}`}
                  </p>
                  <Button variant={today ? "whatsapp" : "outline"} size="sm" asChild>
                    <a
                      href={whatsappAniversario(a.phone, a.full_name.split(" ")[0])}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <WhatsappLogo className="size-4" weight="fill" /> Parabéns
                    </a>
                  </Button>
                </li>
              )
            )}
          </ul>
        </Panel>
      )}
    </div>
  );
}
