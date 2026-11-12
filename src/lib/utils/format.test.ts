import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  calculateAge, categoryNames, formatCpfInput, formatCurrency, formatDate, formatDateTime, formatPhoneInput,
  initials, isValidCpf, maskCpf, nowTimeInSaoPaulo, phoneToWhatsappDigits, todayInSaoPaulo,
} from "./format";

/** Troca espaço não separável (que o Intl usa em "R$ 1,00") por espaço comum. */
const norm = (s: string) => s.replace(/ | /g, " ");

function at(iso: string) {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(iso));
}
afterEach(() => vi.useRealTimers());

describe("formatDate", () => {
  it("data pura não escorrega de dia por causa do fuso", () => {
    expect(formatDate("2026-03-01")).toBe("01/03/2026");
    expect(formatDate("2026-01-01")).toBe("01/01/2026");
    expect(formatDate("2024-02-29")).toBe("29/02/2024");
  });
  it("nulo, vazio e inválido viram travessão", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate(undefined)).toBe("—");
    expect(formatDate("")).toBe("—");
    expect(formatDate("lixo")).toBe("—");
    expect(formatDate(new Date("x"))).toBe("—");
  });
  it("instante UTC logo após a meia-noite ainda é o dia anterior em São Paulo", () => {
    expect(formatDate(new Date("2026-03-01T02:00:00Z"))).toBe("28/02/2026");
    expect(formatDate(new Date("2026-03-01T03:00:00Z"))).toBe("01/03/2026");
  });
});

describe("formatDateTime", () => {
  it("converte para o horário de São Paulo", () => {
    expect(norm(formatDateTime("2026-03-01T01:30:00Z"))).toMatch(/^28\/02\/2026,? 22:30$/);
  });
  it("vazio e inválido", () => {
    expect(formatDateTime(null)).toBe("—");
    expect(formatDateTime("nada")).toBe("—");
  });
});

describe("formatCurrency", () => {
  it("formata em reais", () => {
    expect(norm(formatCurrency(1234.5))).toBe("R$ 1.234,50");
    expect(norm(formatCurrency("80"))).toBe("R$ 80,00");
  });
  it("nulo, vazio e texto inválido viram R$ 0,00 (não NaN)", () => {
    expect(norm(formatCurrency(null))).toBe("R$ 0,00");
    expect(norm(formatCurrency(undefined))).toBe("R$ 0,00");
    expect(norm(formatCurrency("abc"))).toBe("R$ 0,00");
    expect(norm(formatCurrency(""))).toBe("R$ 0,00");
  });
  it("valor negativo mantém o sinal", () => {
    expect(norm(formatCurrency(-10))).toBe("-R$ 10,00");
  });
});

describe("todayInSaoPaulo / nowTimeInSaoPaulo", () => {
  beforeEach(() => vi.useFakeTimers());
  it("01h30 UTC do dia 1º ainda é o último dia do mês anterior (virada de mês)", () => {
    at("2026-03-01T01:30:00Z");
    expect(todayInSaoPaulo()).toBe("2026-02-28");
  });
  it("virada de ano", () => {
    at("2027-01-01T02:59:00Z");
    expect(todayInSaoPaulo()).toBe("2026-12-31");
    at("2027-01-01T03:00:00Z");
    expect(todayInSaoPaulo()).toBe("2027-01-01");
  });
  it("ano bissexto: 29/02 existe", () => {
    at("2028-03-01T02:00:00Z");
    expect(todayInSaoPaulo()).toBe("2028-02-29");
  });
  it("hora de São Paulo, incluindo a meia-noite como 00:xx", () => {
    at("2026-06-10T15:07:00Z");
    expect(nowTimeInSaoPaulo()).toBe("12:07");
    at("2026-06-10T03:05:00Z");
    expect(nowTimeInSaoPaulo()).toBe("00:05");
  });
});

describe("calculateAge", () => {
  it("antes e depois do aniversário", () => {
    at("2026-11-12T15:00:00Z");
    expect(calculateAge("2000-11-12")).toBe(26);
    expect(calculateAge("2000-11-13")).toBe(25);
    expect(calculateAge("2000-11-11")).toBe(26);
    expect(calculateAge("2000-12-01")).toBe(25);
  });
  it("nascido em 29/02 só completa ano em 01/03 nos anos não bissextos", () => {
    at("2026-02-28T15:00:00Z");
    expect(calculateAge("2008-02-29")).toBe(17);
    at("2026-03-01T15:00:00Z");
    expect(calculateAge("2008-02-29")).toBe(18);
  });
  it("usa o dia de São Paulo, não o UTC", () => {
    // 01h UTC de 01/03 ainda é 28/02 em São Paulo
    at("2026-03-01T01:00:00Z");
    expect(calculateAge("2008-03-01")).toBe(17);
  });
  it("nascido hoje tem 0", () => {
    at("2026-11-12T15:00:00Z");
    expect(calculateAge("2026-11-12")).toBe(0);
  });
});

describe("isValidCpf", () => {
  it("aceita CPF válido com ou sem máscara", () => {
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("52998224725")).toBe(true);
  });
  it("rejeita dígito errado, tamanho errado e sequências repetidas", () => {
    expect(isValidCpf("529.982.247-24")).toBe(false);
    expect(isValidCpf("5299822472")).toBe(false);
    expect(isValidCpf("529982247255")).toBe(false);
    expect(isValidCpf("111.111.111-11")).toBe(false);
    expect(isValidCpf("00000000000")).toBe(false);
    expect(isValidCpf("")).toBe(false);
  });
  it("trata dígito verificador 10 como 0", () => {
    // 100.000.001-08: o 1º dígito dá resto 10, que vale 0
    expect(isValidCpf("10000000108")).toBe(true);
  });
});

describe("maskCpf", () => {
  it("esconde o começo e o fim por padrão", () => {
    expect(maskCpf("52998224725")).toBe("***.982.247-**");
  });
  it("full mostra tudo com máscara", () => {
    expect(maskCpf("52998224725", { full: true })).toBe("529.982.247-25");
  });
  it("CPF que perdeu zeros à esquerda é completado", () => {
    expect(maskCpf("1234567", { full: true })).toBe("000.012.345-67");
  });
});

describe("formatCpfInput / formatPhoneInput", () => {
  it("CPF digitado aos poucos", () => {
    expect(formatCpfInput("5")).toBe("5");
    expect(formatCpfInput("5299")).toBe("529.9");
    expect(formatCpfInput("52998224725")).toBe("529.982.247-25");
    expect(formatCpfInput("529982247259999")).toBe("529.982.247-25");
    expect(formatCpfInput("abc")).toBe("");
  });
  it("telefone fixo (10) e celular (11)", () => {
    expect(formatPhoneInput("1933334444")).toBe("(19) 3333-4444");
    expect(formatPhoneInput("19999998888")).toBe("(19) 99999-8888");
    expect(formatPhoneInput("19")).toBe("19");
    expect(formatPhoneInput("199")).toBe("(19) 9");
    expect(formatPhoneInput("")).toBe("");
  });
});

describe("phoneToWhatsappDigits", () => {
  it("coloca o 55 quando falta", () => {
    expect(phoneToWhatsappDigits("(19) 99999-8888")).toBe("5519999998888");
  });
  it("não duplica o 55 quando já tem", () => {
    expect(phoneToWhatsappDigits("+55 19 99999-8888")).toBe("5519999998888");
  });
  // BUG: DDD 55 (Santa Maria/RS) começa com "55", então o número local de 11 dígitos
  // é tomado como se já tivesse o código do país e o wa.me abre um número errado.
  it("celular com DDD 55 recebe o código do país", () => {
    expect(phoneToWhatsappDigits("(55) 99999-8888")).toBe("5555999998888");
  });
});

describe("initials", () => {
  it("primeira e última palavra", () => {
    expect(initials("maria da silva souza")).toBe("MS");
  });
  it("uma palavra usa as duas primeiras letras", () => {
    expect(initials("Ana")).toBe("AN");
  });
  it("vazio e espaços extras", () => {
    expect(initials("")).toBe("?");
    expect(initials("   ")).toBe("?");
    expect(initials("  João   Lima ")).toBe("JL");
  });
});

describe("categoryNames", () => {
  it("junta os nomes ou diz Sem turma", () => {
    expect(categoryNames([{ name: "A" }, { name: "B" }])).toBe("A, B");
    expect(categoryNames([])).toBe("Sem turma");
    expect(categoryNames(null)).toBe("Sem turma");
    expect(categoryNames(undefined)).toBe("Sem turma");
  });
});
