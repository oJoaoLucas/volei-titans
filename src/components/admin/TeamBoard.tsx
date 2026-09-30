import { BellRinging, Megaphone, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { NoticeDialog } from "@/components/admin/NoticeDialog";
import { Panel } from "@/components/admin/Panel";
import { RemoveNoticeButton } from "@/components/admin/RemoveNoticeButton";
import { WEEKDAY_NAMES } from "@/lib/utils/format";
import type { NoticeKind, TeamNotice } from "@/lib/types";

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

function whenLabel(notice: TeamNotice, today: string) {
  if (!notice.event_date) return null;
  const [, m, d] = notice.event_date.split("-");
  const weekday = WEEKDAY_NAMES[new Date(`${notice.event_date}T12:00:00Z`).getUTCDay()].slice(0, 3);
  const day =
    notice.event_date === today
      ? "Hoje"
      : notice.event_date === addDays(today, 1)
        ? "Amanhã"
        : `${weekday}, ${d}/${m}`;
  return notice.event_time ? `${day} às ${notice.event_time.slice(0, 5)}` : day;
}

/** Quadro da equipe no Início: avisos, lembretes e reuniões. Itens com data somem sozinhos depois dela. */
export function TeamBoard({ notices, today }: { notices: TeamNotice[]; today: string }) {
  return (
    <Panel title="Quadro da equipe" action={<NoticeDialog today={today} />}>
      {notices.length === 0 ? (
        <p className="rounded-xl bg-secondary px-4 py-5 text-center text-muted-foreground">
          Nada no quadro. Use <strong>Novo</strong> para deixar um aviso, lembrete ou reunião para a equipe.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {notices.map((notice) => {
            const kind = KIND[notice.kind];
            const Icon = kind.icon;
            const when = whenLabel(notice, today);
            const isToday = notice.event_date === today;
            return (
              <li key={notice.id} className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
                <span className={cn("mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl", kind.chip)}>
                  <Icon className="size-5" weight="fill" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-semibold">
                    <span className="text-muted-foreground">{kind.label}</span>
                    {when && (
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", isToday ? "bg-gold text-gold-foreground" : "bg-secondary text-secondary-foreground")}>
                        {when}
                      </span>
                    )}
                  </p>
                  <p className="text-lg leading-tight font-bold">{notice.title}</p>
                  {notice.body && <p className="mt-1 whitespace-pre-line text-muted-foreground">{notice.body}</p>}
                  {notice.created_by && <p className="mt-1 text-xs text-muted-foreground">por {notice.created_by}</p>}
                </div>
                <RemoveNoticeButton id={notice.id} name={notice.title} />
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
