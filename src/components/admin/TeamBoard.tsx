import Link from "next/link";
import { ArrowRight, BellRinging, CalendarDots, MapPin, Megaphone, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { NoticeDialog } from "@/components/admin/NoticeDialog";
import { Panel } from "@/components/admin/Panel";
import { RemoveNoticeButton } from "@/components/admin/RemoveNoticeButton";
import { WEEKDAY_NAMES } from "@/lib/utils/format";
import { isAway } from "@/lib/utils/agenda";
import type { NoticeKind, TeamEvent, TeamNotice } from "@/lib/types";

const KIND: Record<NoticeKind, { label: string; icon: typeof Megaphone; chip: string }> = {
  aviso: { label: "Aviso", icon: Megaphone, chip: "bg-primary/10 text-primary" },
  lembrete: { label: "Lembrete", icon: BellRinging, chip: "bg-gold/25 text-gold-text" },
  reuniao: { label: "Reunião", icon: UsersThree, chip: "bg-header text-header-foreground" },
};

function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function whenLabel(date: string | null, time: string | null, today: string) {
  if (!date) return null;
  const [, m, d] = date.split("-");
  const weekday = WEEKDAY_NAMES[new Date(`${date}T12:00:00Z`).getUTCDay()].slice(0, 3);
  const day = date === today ? "Hoje" : date === addDays(today, 1) ? "Amanhã" : `${weekday}, ${d}/${m}`;
  return time ? `${day} às ${time.slice(0, 5)}` : day;
}

type Entry =
  | { type: "notice"; stamp: string | null; notice: TeamNotice }
  | { type: "event"; stamp: string; event: TeamEvent };

/**
 * Quadro da equipe no Início: avisos, lembretes, reuniões e os próximos eventos da Agenda.
 * Tudo que tem data vem primeiro (o mais perto no topo); avisos sem data ficam no fim.
 */
export function TeamBoard({ notices, events, today }: { notices: TeamNotice[]; events: TeamEvent[]; today: string }) {
  const entries: Entry[] = [
    ...notices.map((notice) => ({
      type: "notice" as const,
      stamp: notice.event_date ? `${notice.event_date}${notice.event_time ?? "00:00"}` : null,
      notice,
    })),
    ...events.map((event) => ({ type: "event" as const, stamp: `${event.event_date}${event.event_time ?? "00:00"}`, event })),
  ];
  const dated = entries.filter((e) => e.stamp).sort((a, b) => a.stamp!.localeCompare(b.stamp!));
  const undated = entries.filter((e) => !e.stamp);

  return (
    <Panel title="Quadro da equipe" action={<NoticeDialog today={today} />}>
      {entries.length === 0 ? (
        <p className="rounded-xl bg-secondary px-4 py-5 text-center text-muted-foreground">
          Nada no quadro. Use <strong>Novo</strong> para deixar um aviso, lembrete ou reunião para a equipe.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {[...dated, ...undated].map((entry) =>
            entry.type === "event" ? (
              <EventItem key={`e-${entry.event.id}`} event={entry.event} today={today} />
            ) : (
              <NoticeItem key={`n-${entry.notice.id}`} notice={entry.notice} today={today} />
            )
          )}
        </ul>
      )}
      <Link
        href="/admin/agenda"
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
      >
        Ver agenda completa <ArrowRight className="size-4" />
      </Link>
    </Panel>
  );
}

function WhenChip({ date, time, today }: { date: string | null; time: string | null; today: string }) {
  const when = whenLabel(date, time, today);
  if (!when) return null;
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-bold",
        date === today ? "bg-gold text-gold-foreground" : "bg-secondary text-secondary-foreground"
      )}
    >
      {when}
    </span>
  );
}

function NoticeItem({ notice, today }: { notice: TeamNotice; today: string }) {
  const kind = KIND[notice.kind];
  const Icon = kind.icon;
  return (
    <li className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
      <span className={cn("mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl", kind.chip)}>
        <Icon className="size-5" weight="fill" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-semibold">
          <span className="text-muted-foreground">{kind.label}</span>
          <WhenChip date={notice.event_date} time={notice.event_time} today={today} />
        </p>
        <p className="text-base leading-tight font-bold">{notice.title}</p>
        {notice.body && <p className="mt-1 whitespace-pre-line text-muted-foreground">{notice.body}</p>}
        {notice.created_by && <p className="mt-1 text-xs text-muted-foreground">por {notice.created_by}</p>}
      </div>
      <RemoveNoticeButton id={notice.id} name={notice.title} />
    </li>
  );
}

/** Evento da Agenda dentro do quadro: só leitura aqui; editar e remover ficam na Agenda. */
function EventItem({ event, today }: { event: TeamEvent; today: string }) {
  return (
    <li className="py-3.5 first:pt-0 last:pb-0">
      <Link href="/admin/agenda" className="group flex items-start gap-3">
        <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <CalendarDots className="size-5" weight="fill" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-semibold">
            <span className="text-muted-foreground">Agenda</span>
            <WhenChip date={event.event_date} time={event.event_time} today={today} />
            {isAway(event.city) && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">Fora de Araras</span>
            )}
          </p>
          <p className="text-base leading-tight font-bold break-words group-hover:underline">{event.title}</p>
          <p className="mt-1 flex items-start gap-1.5 text-muted-foreground">
            <MapPin className="mt-1 size-4 shrink-0" />
            <span className="min-w-0 break-words">
              {event.location}, {event.city}
            </span>
          </p>
        </div>
      </Link>
    </li>
  );
}
