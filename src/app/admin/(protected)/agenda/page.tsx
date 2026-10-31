import { CalendarDots, Clock, MapPin, NavigationArrow, WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { listEvents } from "@/lib/data/events";
import { EventDialog } from "@/components/admin/EventDialog";
import { RemoveEventButton } from "@/components/admin/RemoveEventButton";
import { EmptyState } from "@/components/brand/EmptyState";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { Button } from "@/components/ui/button";
import { MONTH_NAMES, todayInSaoPaulo } from "@/lib/utils/format";
import { formatEventTime, isAway, mapsUrl, weekdayOf, whatsappAgenda, whatsappEvento } from "@/lib/utils/agenda";
import type { TeamEvent } from "@/lib/types";

export const metadata = { title: "Agenda | Titans Araras" };

function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "Hoje", "Amanhã" ou nada: o dia e o mês já aparecem no bloco da data */
function relativeDay(date: string, today: string) {
  if (date === today) return "Hoje";
  if (date === addDays(today, 1)) return "Amanhã";
  return null;
}

/** Agrupa por mês ("Novembro de 2026") mantendo a ordem que veio do banco */
function byMonth(events: TeamEvent[]) {
  const groups: { key: string; label: string; events: TeamEvent[] }[] = [];
  for (const event of events) {
    const [y, m] = event.event_date.split("-");
    const key = `${y}-${m}`;
    let group = groups.at(-1);
    if (!group || group.key !== key) {
      group = { key, label: `${MONTH_NAMES[Number(m) - 1]} de ${y}`, events: [] };
      groups.push(group);
    }
    group.events.push(event);
  }
  return groups;
}

function EventRow({ event, today, past = false }: { event: TeamEvent; today: string; past?: boolean }) {
  const day = event.event_date.slice(8, 10);
  const month = MONTH_NAMES[Number(event.event_date.slice(5, 7)) - 1].slice(0, 3);
  const relative = past ? null : relativeDay(event.event_date, today);
  const away = isAway(event.city);

  return (
    <li className={cn("flex items-start gap-3 py-4 first:pt-0 last:pb-0", past && "opacity-70")}>
      <div
        className={cn(
          "flex w-14 shrink-0 flex-col items-center rounded-xl py-1.5 leading-none",
          relative === "Hoje" ? "bg-gold text-gold-foreground" : "bg-header text-header-foreground"
        )}
      >
        <span className="font-heading text-3xl">{day}</span>
        <span className="text-xs font-bold uppercase">{month}</span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-muted-foreground">
          <span>{weekdayOf(event.event_date)}</span>
          {relative && (
            <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-gold-foreground">{relative}</span>
          )}
          {away && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">Fora de Araras</span>
          )}
        </p>
        <p className="mt-0.5 text-lg leading-tight font-bold break-words">{event.title}</p>

        <ul className="mt-1.5 flex flex-col gap-1 text-muted-foreground">
          <li className="flex items-start gap-1.5">
            <Clock className="mt-1 size-4 shrink-0" />
            <span>{event.event_time ? formatEventTime(event.event_time) : "Horário a definir"}</span>
          </li>
          <li className="flex items-start gap-1.5">
            <MapPin className="mt-1 size-4 shrink-0" />
            <span className="min-w-0 break-words">
              {event.location}, {event.city}
            </span>
          </li>
        </ul>

        {event.notes && <p className="mt-2 rounded-xl bg-secondary px-3 py-2 whitespace-pre-line break-words">{event.notes}</p>}

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {!past && (
            <a
              href={mapsUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-input px-3 text-sm font-semibold hover:bg-secondary"
            >
              <NavigationArrow className="size-4" /> Como chegar
            </a>
          )}
          {!past && (
            <Button variant="whatsapp" size="sm" asChild>
              <a href={whatsappEvento(event)} target="_blank" rel="noopener noreferrer">
                <WhatsappLogo className="size-4" weight="fill" /> Mandar
              </a>
            </Button>
          )}
          <EventDialog event={event} />
          <RemoveEventButton id={event.id} name={event.title} />
        </div>
      </div>
    </li>
  );
}

export default async function AgendaPage() {
  const today = todayInSaoPaulo();
  const { upcoming, past } = await listEvents(today);
  const awayCount = upcoming.filter((e) => isAway(e.city)).length;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Agenda"
        description={
          upcoming.length === 0
            ? "Amistosos, jogos e eventos do time. Só a comissão vê."
            : `${upcoming.length} ${upcoming.length === 1 ? "evento marcado" : "eventos marcados"}${awayCount > 0 ? `, ${awayCount} fora de Araras` : ""}. Só a comissão vê.`
        }
        actions={
          <>
            {upcoming.length > 0 && (
              <Button variant="whatsapp" asChild>
                <a href={whatsappAgenda(upcoming)} target="_blank" rel="noopener noreferrer">
                  <WhatsappLogo className="size-5" weight="fill" /> Mandar agenda
                </a>
              </Button>
            )}
            <EventDialog />
          </>
        }
      />

      {upcoming.length === 0 ? (
        <EmptyState
          icon={CalendarDots}
          title="Nada marcado"
          description='Toque em "Novo evento" para colocar um amistoso, jogo ou evento na agenda.'
        />
      ) : (
        byMonth(upcoming).map((group) => (
          <Panel key={group.key} title={group.label}>
            <ul className="divide-y divide-border">
              {group.events.map((event) => (
                <EventRow key={event.id} event={event} today={today} />
              ))}
            </ul>
          </Panel>
        ))
      )}

      {past.length > 0 && (
        <details className="group rounded-2xl border border-border bg-card p-4 md:p-5">
          <summary className="cursor-pointer text-lg font-bold select-none">
            Já passaram <span className="font-normal text-muted-foreground">({past.length === 20 ? "últimos 20" : past.length})</span>
          </summary>
          <ul className="mt-4 divide-y divide-border">
            {past.map((event) => (
              <EventRow key={event.id} event={event} today={today} past />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
