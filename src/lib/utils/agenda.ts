import { WEEKDAY_NAMES } from "./format";
import type { TeamEvent } from "@/lib/types";

/** compara sem acento e sem maiúscula: "Araras", "araras " e "ARARAS" são a mesma cidade */
export function isAway(city: string) {
  return city.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase() !== "araras";
}

export function weekdayOf(date: string) {
  return WEEKDAY_NAMES[new Date(`${date}T12:00:00Z`).getUTCDay()];
}

/** "19:30:00" vira "19h30" */
export function formatEventTime(time: string) {
  return time.slice(0, 5).replace(":", "h");
}

/** Link de busca do Google Maps: funciona com nome do lugar ou endereço, sem chave de API */
export function mapsUrl(event: Pick<TeamEvent, "location" | "city">) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.location}, ${event.city}`)}`;
}

/** Sem número: o WhatsApp abre com a mensagem pronta e a pessoa escolhe o contato ou grupo. */
function shareLink(message: string) {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

function whenLine(event: TeamEvent) {
  const [, m, d] = event.event_date.split("-");
  const day = `${weekdayOf(event.event_date)}, ${d}/${m}`;
  return event.event_time ? `${day} às ${formatEventTime(event.event_time)}` : `${day}, horário a definir`;
}

/** Mensagem de um evento (o *texto* sai em negrito no WhatsApp). */
export function whatsappEvento(event: TeamEvent) {
  const lines = [
    `*${event.title}*`,
    `📅 ${whenLine(event)}`,
    `📍 ${event.location}, ${event.city}`,
    `Como chegar: ${mapsUrl(event)}`,
  ];
  if (event.notes) lines.push("", event.notes);
  return shareLink(lines.join("\n"));
}

/** Mensagem com vários eventos de uma vez (a agenda que está na tela). */
export function whatsappAgenda(events: TeamEvent[]) {
  const blocks = events.map((event) => {
    const lines = [`*${whenLine(event)}*`, event.title, `📍 ${event.location}, ${event.city}`];
    if (event.notes) lines.push(event.notes);
    return lines.join("\n");
  });
  return shareLink(["*Agenda do Titans Araras* 🏐", ...blocks].join("\n\n"));
}
