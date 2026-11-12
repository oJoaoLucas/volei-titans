import { describe, expect, it } from "vitest";
import { categoryLabel, incomeCategoryLabel, methodLabel } from "./finance-labels";

describe("methodLabel", () => {
  it("traduz a chave", () => expect(methodLabel("pix")).toBe("Pix"));
  it("nulo, vazio ou desconhecido vira traço", () => {
    expect(methodLabel(null)).toBe("-");
    expect(methodLabel(undefined)).toBe("-");
    expect(methodLabel("")).toBe("-");
    expect(methodLabel("cheque")).toBe("-");
  });
});

describe("categoryLabel", () => {
  it("corta a explicação entre parênteses", () => expect(categoryLabel("material")).toBe("Material"));
  it("mantém rótulo sem parênteses", () => expect(categoryLabel("arbitragem")).toBe("Arbitragem"));
  it("desconhecido ou nulo cai em Outros", () => {
    expect(categoryLabel("xyz")).toBe("Outros");
    expect(categoryLabel(null)).toBe("Outros");
  });
});

describe("incomeCategoryLabel", () => {
  it("corta parênteses", () => expect(incomeCategoryLabel("rifa")).toBe("Rifa"));
  it("desconhecido cai em Outros", () => expect(incomeCategoryLabel(undefined)).toBe("Outros"));
});
