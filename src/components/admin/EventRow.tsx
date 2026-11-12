import { Clock, MapPin, NavigationArrow, WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { EventDialog } from "@/components/admin/EventDialog";
import { RemoveEventButton } from "@/components/admin/RemoveEventButton";
import { Button } from "@/components/ui/button";
import { MONTH_NAMES } from "@/lib/utils/format";
import { formatEventTime, isAway, mapsUrl, weekdayOf, whatsappEvento } from "@/lib/utils/agenda";
import type { TeamEvent } from "@/lib/types";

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

/**
 * Um evento em lista: Agenda (próximos) ou Relatórios → Eventos antigos (`past`).
 * Nos antigos some "Como chegar" e "Mandar", e o ano aparece no bloco da data.
 */
export function EventRow({ event, today, past = false }: { event: TeamEvent; today: string; past?: boolean }) {
  const day = event.event_date.slice(8, 10);
  const month = MONTH_NAMES[Number(event.event_date.slice(5, 7)) - 1].slice(0, 3);
  const relative = past ? null : relativeDay(event.event_date, today);
  const away = isAway(event.city);

  return (
    <li className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
      <div
        className={cn(
          "flex w-14 shrink-0 flex-col items-center rounded-xl py-1.5 leading-none",
          relative === "Hoje" ? "bg-gold text-gold-foreground" : past ? "bg-secondary text-secondary-foreground" : "bg-header text-header-foreground"
        )}
      >
        <span className="font-heading text-xl">{day}</span>
        <span className="text-xs font-bold uppercase">{month}</span>
        {past && <span className="mt-0.5 text-[0.65rem] font-semibold opacity-80">{event.event_date.slice(0, 4)}</span>}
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
        <p className="mt-0.5 text-base leading-tight font-bold break-words">{event.title}</p>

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
