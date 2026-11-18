import { describe, expect, it } from "vitest";
import type { Category } from "@/lib/types";
import { daysInWords, daysWithArticles, toSiteTurmas } from "./turmas";

let n = 0;
const cat = (over: Partial<Category>): Category => ({
  id: `c${++n}`, name: "Turma", training_days: [1, 3], training_time: null, active: true, created_at: "", ...over,
});

describe("toSiteTurmas", () => {
  it("mostra a turma Sub 12+ como Titans Teens e marca a lista de espera", () => {
    const [t] = toSiteTurmas([cat({ name: "Sub 12+ Feminino" })]);
    expect(t.label).toBe("Titans Teens Feminino");
    expect(t.naipe).toBe("feminino");
    expect(t.teens).toBe(true);
    expect(toSiteTurmas([cat({ name: "Titans Teens Masculino Sábado" })])[0]).toMatchObject({ label: "Titans Teens Masculino", teens: true });
    expect(toSiteTurmas([cat({ name: "Sub 15 Sábado" })])[0]).toMatchObject({ label: "Sub 15", teens: false });
    expect(toSiteTurmas([cat({ name: "30+ Feminino Seg/Qua" })])[0].teens).toBe(false);
  });

  it("tira os dias do nome e detecta o naipe", () => {
    const [t] = toSiteTurmas([cat({ name: "30+ Feminino Seg/Qua", training_days: [1, 3], training_time: "19:30:00" })]);
    expect(t.label).toBe("30+ Feminino");
    expect(t.naipe).toBe("feminino");
    expect(t.time).toBe("19h30");
  });

  it("tira dias por extenso, com 'e' e com -feira", () => {
    expect(toSiteTurmas([cat({ name: "Masculino Terça e Quinta" })])[0].label).toBe("Masculino");
    expect(toSiteTurmas([cat({ name: "Sub 15 Sábado" })])[0].label).toBe("Sub 15");
    expect(toSiteTurmas([cat({ name: "Livre Segunda-feira, Quarta-feira" })])[0].label).toBe("Livre");
  });

  it("palavras que só começam parecido com dia ficam no nome", () => {
    expect(toSiteTurmas([cat({ name: "Quadra Coberta" })])[0].label).toBe("Quadra Coberta");
    expect(toSiteTurmas([cat({ name: "Terceira Idade" })])[0].label).toBe("Terceira Idade");
    expect(toSiteTurmas([cat({ name: "Domínio Livre" })])[0].label).toBe("Domínio Livre");
  });

  it("nome que é só dia não fica vazio", () => {
    expect(toSiteTurmas([cat({ name: "Seg/Qua" })])[0].label).toBe("Seg/Qua");
  });

  it("naipe nulo quando o nome não diz", () => {
    expect(toSiteTurmas([cat({ name: "Iniciantes" })])[0].naipe).toBeNull();
    expect(toSiteTurmas([cat({ name: "Time Masculino" })])[0].naipe).toBe("masculino");
  });

  it("some inativa, sem dia de treino e a Comissão Técnica", () => {
    const r = toSiteTurmas([
      cat({ name: "Ativa" }),
      cat({ name: "Inativa", active: false }),
      cat({ name: "Sem dia", training_days: [] }),
      cat({ name: "Comissão Técnica" }),
      cat({ name: "COMISSAO tecnica" }),
    ]);
    expect(r.map((t) => t.label)).toEqual(["Ativa"]);
  });

  it("ordena pelo primeiro dia e depois pelo nome; dias saem ordenados", () => {
    const r = toSiteTurmas([
      cat({ name: "Zeta", training_days: [3, 1] }),
      cat({ name: "Beta", training_days: [1] }),
      cat({ name: "Alfa", training_days: [0, 6] }),
    ]);
    expect(r.map((t) => t.label)).toEqual(["Alfa", "Beta", "Zeta"]);
    expect(r[2].days).toEqual([1, 3]);
  });

  it("formata horário: 19:00 vira 19h, 07:05 vira 7h05, vazio vira null", () => {
    expect(toSiteTurmas([cat({ training_time: "19:00:00" })])[0].time).toBe("19h");
    expect(toSiteTurmas([cat({ training_time: "07:05:00" })])[0].time).toBe("7h05");
    expect(toSiteTurmas([cat({ training_time: null })])[0].time).toBeNull();
  });

  it("não altera a lista de entrada", () => {
    const c = cat({ training_days: [3, 1] });
    toSiteTurmas([c]);
    expect(c.training_days).toEqual([3, 1]);
  });
});

describe("daysInWords / daysWithArticles", () => {
  it("um, dois e três dias", () => {
    expect(daysInWords([5])).toBe("sexta");
    expect(daysInWords([1, 3])).toBe("segunda e quarta");
    expect(daysInWords([1, 3, 5])).toBe("segunda, quarta e sexta");
    expect(daysInWords([])).toBe("");
  });
  it("artigo certo: sábado e domingo são 'no'", () => {
    expect(daysWithArticles([6])).toBe("no sábado");
    expect(daysWithArticles([0])).toBe("no domingo");
    expect(daysWithArticles([1, 3])).toBe("na segunda e na quarta");
    expect(daysWithArticles([2, 6])).toBe("na terça e no sábado");
    expect(daysWithArticles([])).toBe("");
  });
});
