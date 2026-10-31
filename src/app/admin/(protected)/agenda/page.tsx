import { CalendarDots, WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { listUpcomingAll } from "@/lib/data/events";
import { EventDialog } from "@/components/admin/EventDialog";
import { EventRow } from "@/components/admin/EventRow";
import { EmptyState } from "@/components/brand/EmptyState";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { Button } from "@/components/ui/button";
import { MONTH_NAMES, todayInSaoPaulo } from "@/lib/utils/format";
import { isAway, whatsappAgenda } from "@/lib/utils/agenda";
import type { TeamEvent } from "@/lib/types";

export const metadata = { title: "Agenda | Titans Araras" };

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

export default async function AgendaPage() {
  const today = todayInSaoPaulo();
  const upcoming = await listUpcomingAll(today);
  const awayCount = upcoming.filter((e) => isAway(e.city)).length;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Agenda"
        description={
          upcoming.length === 0
            ? "Amistosos, jogos e eventos do time. Só a comissão vê. Os que já passaram ficam em Relatórios, Eventos antigos."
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

    </div>
  );
}
