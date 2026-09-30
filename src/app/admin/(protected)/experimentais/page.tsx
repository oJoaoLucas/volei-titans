import Link from "next/link";
import { CalendarBlank, HandWaving, Note, WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { listCategories } from "@/lib/data/categories";
import { listTrialRequests } from "@/lib/data/trials";
import { DeleteTrialButton, TrialActions } from "@/components/admin/TrialActions";
import { ScheduleTrialDialog } from "@/components/admin/ScheduleTrialDialog";
import { EmptyState } from "@/components/brand/EmptyState";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/PageHeader";
import { WEEKDAY_NAMES, formatDate, todayInSaoPaulo } from "@/lib/utils/format";
import { whatsappExperimental } from "@/lib/utils/whatsapp";
import type { TrialRequest } from "@/lib/types";

const TABS = [
  { key: "novas", label: "Novas" },
  { key: "agendadas", label: "Agendadas" },
  { key: "encerradas", label: "Encerradas" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function groupOf(trial: TrialRequest): TabKey {
  if (trial.status === "novo") return "novas";
  if (trial.status === "agendada") return "agendadas";
  return "encerradas";
}

const EMPTY: Record<TabKey, { title: string; description: string }> = {
  novas: {
    title: "Nenhum pedido novo",
    description: "Quando alguém pedir uma aula experimental pelo link de inscrição, o pedido aparece aqui.",
  },
  agendadas: {
    title: "Nenhuma aula marcada",
    description: 'Nos pedidos novos, toque em "Agendar" para marcar o dia da aula.',
  },
  encerradas: {
    title: "Nada encerrado ainda",
    description: "Quem já fez a aula ou desistiu fica aqui.",
  },
};

const STATUS_LABEL: Record<string, string> = { compareceu: "Fez a aula", desistiu: "Não fez a aula" };

function dateHeading(date: string, today: string) {
  const tomorrow = new Date(`${today}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  if (date === today) return "Hoje";
  if (date === tomorrow.toISOString().slice(0, 10)) return "Amanhã";
  return weekdayAndDate(date);
}

/** Agrupa as aulas marcadas por dia (a lista já vem na ordem da data). */
function groupByDate(list: TrialRequest[]): [string, TrialRequest[]][] {
  const groups = new Map<string, TrialRequest[]>();
  for (const t of list) {
    const key = t.scheduled_date ?? "sem-data";
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  return [...groups.entries()];
}

function weekdayAndDate(date: string) {
  const weekday = WEEKDAY_NAMES[new Date(`${date}T12:00:00Z`).getUTCDay()];
  return `${weekday}, ${formatDate(date).slice(0, 5)}`;
}

export default async function ExperimentaisPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const tab: TabKey = TABS.some((t) => t.key === params.aba) ? (params.aba as TabKey) : "novas";

  const [all, categories] = await Promise.all([listTrialRequests(), listCategories()]);
  const today = todayInSaoPaulo();
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  const counts: Record<TabKey, number> = { novas: 0, agendadas: 0, encerradas: 0 };
  for (const t of all) counts[groupOf(t)]++;

  // quem espera há mais tempo aparece primeiro; as agendadas seguem a data da aula
  const visible = all
    .filter((t) => groupOf(t) === tab)
    .sort((a, b) =>
      tab === "novas"
        ? a.created_at.localeCompare(b.created_at)
        : tab === "agendadas"
          ? (a.scheduled_date ?? "").localeCompare(b.scheduled_date ?? "")
          : b.created_at.localeCompare(a.created_at)
    );

  function renderCards(list: TrialRequest[]) {
    return list.map((trial) => {
            const interests = trial.category_ids.map((id) => categoryName.get(id)).filter(Boolean) as string[];
            const firstName = trial.full_name.split(" ")[0];
            return (
              <li
                key={trial.id}
                className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-card p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xl leading-tight font-bold">{trial.full_name}</p>
                    <p className="text-sm text-muted-foreground">Pediu em {formatDate(trial.created_at)}</p>
                  </div>
                  <DeleteTrialButton trial={trial} />
                </div>

                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {interests.length === 0 ? (
                      <span className="text-sm text-muted-foreground">Sem turma escolhida</span>
                    ) : (
                      interests.map((name) => (
                        <span key={name} className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                          {name}
                        </span>
                      ))
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <p className="whitespace-nowrap">{trial.phone}</p>
                    <Button variant="whatsapp" size="sm" asChild>
                      <a
                        href={whatsappExperimental(trial.phone, firstName)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Chamar ${firstName} no WhatsApp`}
                      >
                        <WhatsappLogo className="size-4" weight="fill" /> Chamar
                      </a>
                    </Button>
                  </div>

                  {trial.status === "agendada" && trial.scheduled_date && (
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-2 font-semibold">
                        <CalendarBlank className="size-5 shrink-0 text-primary" weight="fill" />
                        {weekdayAndDate(trial.scheduled_date)}
                        {trial.scheduled_date === today && <span className="text-sm font-bold text-gold-text">hoje</span>}
                      </p>
                      <ScheduleTrialDialog trial={trial} today={today} label="Mudar" variant="ghost" className="h-9 px-3 text-sm" />
                    </div>
                  )}

                  {STATUS_LABEL[trial.status] && (
                    <p className="text-sm font-semibold text-muted-foreground">{STATUS_LABEL[trial.status]}</p>
                  )}

                  {trial.admin_note && (
                    <p className="flex items-start gap-2 text-sm text-muted-foreground">
                      <Note className="mt-0.5 size-4 shrink-0" weight="fill" />
                      {trial.admin_note}
                    </p>
                  )}
                </div>

                <TrialActions trial={trial} today={today} />
              </li>
            );
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Aula experimental"
        description={
          counts.novas > 0
            ? `${counts.novas} ${counts.novas === 1 ? "pessoa esperando" : "pessoas esperando"} contato, a mais antiga primeiro.`
            : "Pedidos feitos pelo link público de inscrição."
        }
      />

      <nav className="grid grid-cols-3 gap-1 rounded-full bg-secondary p-1.5 md:flex md:w-fit" aria-label="Situação dos pedidos">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "novas" ? "/admin/experimentais" : `/admin/experimentais?aba=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "relative flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-full px-2 text-[0.95rem] font-semibold transition-colors md:px-5 md:text-base",
              tab === t.key ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
            {counts[t.key] > 0 && (
              // no celular o contador fica no cantinho da aba para não apertar o nome
              <span className="absolute -top-1 right-0.5 flex min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-gold-foreground md:static md:px-1.5 md:text-xs">
                {counts[t.key]}
              </span>
            )}
          </Link>
        ))}
      </nav>

      {visible.length === 0 ? (
        <EmptyState icon={HandWaving} title={EMPTY[tab].title} description={EMPTY[tab].description} />
      ) : (
        tab === "agendadas" ? (
          <div className="flex flex-col gap-6">
            {groupByDate(visible).map(([date, list]) => (
              <section key={date} aria-label={dateHeading(date, today)}>
                <h2 className="mb-3 flex items-center gap-2 text-2xl">
                  <CalendarBlank className="size-6 text-primary" weight="fill" />
                  {dateHeading(date, today)}
                  <span className="rounded-full bg-secondary px-2 text-sm font-bold text-muted-foreground">{list.length}</span>
                </h2>
                <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">{renderCards(list)}</ul>
              </section>
            ))}
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">{renderCards(visible)}</ul>
        )
      )}
    </div>
  );
}
