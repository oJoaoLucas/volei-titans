import { describe, expect, it } from "vitest";
import type { TeamEvent } from "@/lib/types";
import { formatEventTime, isAway, mapsUrl, weekdayOf, whatsappAgenda, whatsappEvento } from "./agenda";

const ev = (over: Partial<TeamEvent> = {}): TeamEvent => ({
  id: "1", title: "Amistoso", event_date: "2026-11-12", event_time: "19:30:00", location: "Ginásio Municipal", city: "Araras",
  notes: null, created_by: null, created_at: "", updated_at: "", ...over,
});

/** Texto da mensagem dentro do link wa.me. */
const msg = (url: string) => decodeURIComponent(url.split("text=")[1]);

describe("isAway", () => {
  it("Araras em qualquer grafia é jogo em casa", () => {
    for (const c of ["Araras", "araras", "  ARARAS ", "Árarás"]) expect(isAway(c), c).toBe(false);
  });
  it("outras cidades são fora, inclusive nome parecido", () => {
    expect(isAway("Limeira")).toBe(true);
    expect(isAway("Araras do Sul")).toBe(true);
    expect(isAway("")).toBe(true);
  });
});

describe("weekdayOf", () => {
  it("acerta o dia da semana, sem sofrer com fuso", () => {
    expect(weekdayOf("2026-11-12")).toBe("Quinta");
    expect(weekdayOf("2026-11-15")).toBe("Domingo");
    expect(weekdayOf("2028-02-29")).toBe("Terça");
    expect(weekdayOf("2026-01-01")).toBe("Quinta");
  });
});

describe("formatEventTime", () => {
  it("corta os segundos", () => {
    expect(formatEventTime("19:30:00")).toBe("19h30");
    expect(formatEventTime("07:05")).toBe("07h05");
  });
});

describe("mapsUrl", () => {
  it("codifica local e cidade", () => {
    const u = mapsUrl({ location: "Quadra do Zé & Cia", city: "São Paulo" });
    expect(u).toContain("query=");
    expect(u).not.toContain(" ");
    expect(decodeURIComponent(u.split("query=")[1])).toBe("Quadra do Zé & Cia, São Paulo");
  });
});

describe("whatsappEvento", () => {
  it("monta a mensagem com dia, hora e local", () => {
    const m = msg(whatsappEvento(ev()));
    expect(m).toContain("*Amistoso*");
    expect(m).toContain("Quinta, 12/11 às 19h30");
    expect(m).toContain("Ginásio Municipal, Araras");
    expect(m).not.toContain("Observações");
  });
  it("sem horário diz 'horário a definir'", () => {
    expect(msg(whatsappEvento(ev({ event_time: null })))).toContain("Quinta, 12/11, horário a definir");
  });
  it("inclui observações quando existem", () => {
    expect(msg(whatsappEvento(ev({ notes: "Levar camisa branca" })))).toContain("*Observações:*\nLevar camisa branca");
  });
  it("link sem número de telefone", () => {
    expect(whatsappEvento(ev())).toMatch(/^https:\/\/wa\.me\/\?text=/);
  });
});

describe("whatsappAgenda", () => {
  it("junta vários eventos", () => {
    const m = msg(whatsappAgenda([ev(), ev({ title: "Torneio", event_date: "2026-11-14", event_time: null, notes: "Sábado cedo" })]));
    expect(m).toContain("*Agenda do Titans Araras*");
    expect(m).toContain("Torneio");
    expect(m).toContain("Sábado, 14/11, horário a definir");
    expect(m).toContain("Observações: Sábado cedo");
  });
  it("lista vazia gera só o título", () => {
    expect(msg(whatsappAgenda([]))).toBe("*Agenda do Titans Araras* 🏐");
  });
});
