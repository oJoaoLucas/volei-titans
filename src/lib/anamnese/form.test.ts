import { describe, expect, it } from "vitest";
import { SECTIONS, checkSection, computeAlerts, displayValue, sectionsFor, type Field } from "./form";

const sec = (id: string) => SECTIONS.find((s) => s.id === id)!;
const triagemOk = { any_yes: false, certificate_status: "ok", valid: true };

describe("estrutura do formulário", () => {
  it("chaves de campo únicas em todo o formulário", () => {
    const keys = SECTIONS.flatMap((s) => s.fields.map((f) => f.key));
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("campos de escolha têm opções sem valor repetido", () => {
    for (const s of SECTIONS) for (const f of s.fields) {
      if (f.type === "single" || f.type === "multi") {
        const vals = f.options.map(([v]) => v);
        expect(new Set(vals).size, f.key).toBe(vals.length);
      }
    }
  });
  it("campos numéricos têm min menor que max", () => {
    for (const s of SECTIONS) for (const f of s.fields) if (f.type === "number") expect(f.min, f.key).toBeLessThan(f.max);
  });
});

describe("sectionsFor", () => {
  it("completa traz tudo; resumida tira o que não muda entre avaliações", () => {
    expect(sectionsFor("completa")).toHaveLength(SECTIONS.length);
    const ids = sectionsFor("resumida").map((s) => s.id);
    expect(ids).not.toContain("identificacao");
    expect(ids).not.toContain("perfil");
    expect(ids).toContain("dores");
  });
});

describe("checkSection", () => {
  it("campo obrigatório vazio é apontado pelo nome", () => {
    expect(checkSection(sec("identificacao"), {})).toBe("Responda: Sexo.");
  });
  it("espaços em branco não contam como resposta", () => {
    const s = { ...sec("identificacao"), fields: [{ key: "x", label: "Nome", type: "text" as const, required: true }] };
    expect(checkSection(s, { x: "   " })).toBe("Responda: Nome.");
  });
  it("zero é resposta válida em número (0 anos de prática)", () => {
    const s = { ...sec("perfil"), fields: sec("perfil").fields.filter((f) => f.key === "anos_pratica") };
    expect(checkSection(s, { anos_pratica: 0 })).toBeNull();
  });
  it("NaN e texto não valem como número", () => {
    const s = { ...sec("perfil"), fields: sec("perfil").fields.filter((f) => f.key === "anos_pratica") };
    expect(checkSection(s, { anos_pratica: NaN })).toMatch(/^Responda/);
    expect(checkSection(s, { anos_pratica: "5" })).toMatch(/^Responda/);
  });
  it("valor fora da faixa", () => {
    const s = { ...sec("identificacao"), fields: sec("identificacao").fields.filter((f) => f.key === "peso") };
    expect(checkSection(s, { peso: 20 })).toBe("Peso: use um valor entre 30 e 250.");
    expect(checkSection(s, { peso: 30 })).toBeNull();
    expect(checkSection(s, { peso: 250 })).toBeNull();
    expect(checkSection(s, { peso: 251 })).toMatch(/entre 30 e 250/);
  });
  it("multi vazio conta como não respondido", () => {
    const s = { ...sec("perfil"), fields: sec("perfil").fields.filter((f) => f.key === "posicoes") };
    expect(checkSection(s, { posicoes: [] })).toMatch(/^Responda/);
    expect(checkSection(s, { posicoes: ["central"] })).toBeNull();
  });
  it("mapa de dores: precisa marcar algo ou dizer que não sente dor", () => {
    const s = sec("dores");
    expect(checkSection(s, {})).toMatch(/mapa de dores/);
    expect(checkSection(s, { dores: { nenhuma: false, itens: [] } })).toMatch(/mapa de dores/);
    expect(checkSection(s, { dores: { nenhuma: true, itens: [] } })).toBeNull();
    expect(checkSection(s, { dores: { nenhuma: false, itens: [{ regiao: "joelho", lado: "", nota: 5, quando: "apos" }] } })).toMatch(/lado e quando/);
    expect(checkSection(s, { dores: { nenhuma: false, itens: [{ regiao: "joelho", lado: "direito", nota: 5, quando: "apos" }] } })).toBeNull();
  });
});

describe("computeAlerts", () => {
  it("triagem com SIM e atestado pendente bloqueia testes físicos", () => {
    const r = computeAlerts(null, { any_yes: true, certificate_status: "pendente", valid: true });
    expect(r).toEqual([expect.objectContaining({ level: "vermelho" })]);
  });
  it("SIM com atestado entregue não alerta", () => {
    expect(computeAlerts(null, { any_yes: true, certificate_status: "entregue", valid: true })).toEqual([]);
  });
  it("sem triagem ou triagem vencida avisa em amarelo", () => {
    expect(computeAlerts(null, null)).toEqual([expect.objectContaining({ level: "amarelo" })]);
    expect(computeAlerts(null, { ...triagemOk, valid: false })).toEqual([expect.objectContaining({ level: "amarelo" })]);
  });
  it("sem anamnese e com triagem ok não há alertas", () => {
    expect(computeAlerts(null, triagemOk)).toEqual([]);
  });

  it("dor 7+ é vermelha, 4 a 6 amarela, abaixo disso nada", () => {
    const dor = (nota: number, quando = "durante") => ({ dores: { nenhuma: false, itens: [{ regiao: "joelho", lado: "direito", nota, quando }] } });
    expect(computeAlerts(dor(7), triagemOk)[0].level).toBe("vermelho");
    expect(computeAlerts(dor(6), triagemOk)[0].level).toBe("amarelo");
    expect(computeAlerts(dor(4), triagemOk)[0].level).toBe("amarelo");
    expect(computeAlerts(dor(3), triagemOk)).toEqual([]);
  });
  it("dor o tempo todo é vermelha mesmo com nota baixa", () => {
    const r = computeAlerts({ dores: { nenhuma: false, itens: [{ regiao: "ombro", lado: "esquerdo", nota: 2, quando: "sempre" }] } }, triagemOk);
    expect(r[0].level).toBe("vermelho");
    expect(r[0].text).toContain("Ombro (esquerdo)");
    expect(r[0].text).toContain("o tempo todo");
  });
  it("região desconhecida mostra a chave em vez de quebrar", () => {
    const r = computeAlerts({ dores: { nenhuma: false, itens: [{ regiao: "cotovelo2", lado: "", nota: 8, quando: "apos" }] } }, triagemOk);
    expect(r[0].text).toContain("cotovelo2");
  });
  it("lesão que ainda incomoda alerta; lesão curada não", () => {
    const r = computeAlerts({ lesoes: { tornozelo: { teve: true, ainda: true }, joelho: { teve: true, ainda: false }, ombro: { teve: false, ainda: true } } }, triagemOk);
    expect(r).toHaveLength(1);
    expect(r[0].text).toContain("Entorse de tornozelo");
  });
  it("lesão 'outra' usa o nome informado", () => {
    const r = computeAlerts({ lesoes: { outra: { teve: true, ainda: true, nome: "Costela" } } }, triagemOk);
    expect(r[0].text).toContain("Costela");
  });
  it("cirurgia só aparece se tem restrição escrita", () => {
    const r = computeAlerts({ cirurgias: [{ tipo: "joelho", ano: "2020", restricao: "  " }, { tipo: "ombro", ano: "2021", restricao: "sem saque forte" }] }, triagemOk);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ level: "info" });
  });
  it("sono: menos de 6 h alerta, 6 h não; usa vírgula", () => {
    expect(computeAlerts({ sono_horas: 5.5 }, triagemOk)[0].text).toContain("5,5 h");
    expect(computeAlerts({ sono_horas: 6 }, triagemOk)).toEqual([]);
    expect(computeAlerts({ sono_horas: 0 }, triagemOk)).toHaveLength(1);
  });
  it("estresse 4+ alerta, 3 não", () => {
    expect(computeAlerts({ estresse: 4 }, triagemOk)).toHaveLength(1);
    expect(computeAlerts({ estresse: 3 }, triagemOk)).toEqual([]);
  });
  it("treina sem comer gera informação", () => {
    expect(computeAlerts({ antes_treino: "nunca" }, triagemOk)[0].level).toBe("info");
    expect(computeAlerts({ antes_treino: "sempre" }, triagemOk)).toEqual([]);
  });
  it("resposta sem as chaves não estoura", () => {
    expect(computeAlerts({}, triagemOk)).toEqual([]);
    expect(computeAlerts({ dores: { nenhuma: true } }, triagemOk)).toEqual([]);
  });
});

describe("displayValue", () => {
  const single: Field = { key: "k", label: "K", type: "single", options: [["a", "Opção A"]] };
  const multi: Field = { key: "k", label: "K", type: "multi", options: [["a", "Opção A"], ["b", "Opção B"]] };
  it("vazios viram traço", () => {
    for (const v of [undefined, null, "", []]) expect(displayValue(multi, v)).toBe("-");
  });
  it("single e multi usam o rótulo; valor desconhecido aparece cru", () => {
    expect(displayValue(single, "a")).toBe("Opção A");
    expect(displayValue(single, "z")).toBe("z");
    expect(displayValue(multi, ["a", "b", "z"])).toBe("Opção A, Opção B, z");
  });
  it("número com vírgula e unidade; zero aparece", () => {
    const num: Field = { key: "k", label: "K", type: "number", unit: "kg", min: 0, max: 9 };
    expect(displayValue(num, 7.5)).toBe("7,5 kg");
    expect(displayValue(num, 0)).toBe("0 kg");
  });
  it("escala mostra 'x de máx'", () => {
    expect(displayValue({ key: "k", label: "K", type: "scale", min: 1, max: 5 }, 4)).toBe("4 de 5");
  });
});
