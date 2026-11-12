import { describe, expect, it } from "vitest";
import {
  whatsappAniversario, whatsappChamarInscricao, whatsappCobranca, whatsappExperimental, whatsappFaltas, whatsappRecibo,
} from "./whatsapp";

const parts = (url: string) => {
  const [base, text] = url.split("?text=");
  return { base, text: decodeURIComponent(text).replace(/ /g, " ") };
};

describe("links de WhatsApp", () => {
  it("usa o número só com dígitos e o 55 na frente", () => {
    expect(parts(whatsappFaltas("(19) 99999-8888", "Ana")).base).toBe("https://wa.me/5519999998888");
  });

  it("cobrança traz nome, mês e valor em reais", () => {
    const { text } = parts(whatsappCobranca({ phone: "19999998888", firstName: "Bia", monthLabel: "Novembro/2026", amount: 80 }));
    expect(text).toContain("Bia");
    expect(text).toContain("Novembro/2026");
    expect(text).toContain("R$ 80,00");
  });

  it("recibo confirma o pagamento", () => {
    const { text } = parts(whatsappRecibo({ phone: "19999998888", firstName: "Bia", monthLabel: "Novembro/2026", amount: 1234.5 }));
    expect(text).toContain("Confirmando o pagamento");
    expect(text).toContain("R$ 1.234,50");
  });

  it("caracteres especiais do nome não quebram a URL", () => {
    const url = whatsappAniversario("19999998888", "Zé & João #1");
    expect(url.split("?text=")[1]).not.toMatch(/[ &#]/);
    expect(parts(url).text).toContain("Zé & João #1");
  });

  it("inscrição e experimental usam o primeiro nome recebido", () => {
    expect(parts(whatsappChamarInscricao("19999998888", "Carla")).text).toContain("Olá, Carla!");
    expect(parts(whatsappExperimental("19999998888", "Carla")).text).toContain("aula experimental");
  });
});
