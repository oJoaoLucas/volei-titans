import { describe, expect, it } from "vitest";
import { athleteLoginSchema, checkNewPassword, myDataSchema } from "./athlete-area";

const athlete = { cpf: "52998224725", birth_date: "2008-03-09" };

describe("checkNewPassword", () => {
  it("senha boa passa", () => {
    expect(checkNewPassword("bolaquadrada", "bolaquadrada", athlete)).toBeNull();
  });
  it("mínimo de 6 e máximo de 72 caracteres", () => {
    expect(checkNewPassword("abc12", "abc12", athlete)).toMatch(/pelo menos 6/);
    expect(checkNewPassword("abc123", "abc123", athlete)).toBeNull();
    expect(checkNewPassword("a".repeat(72), "a".repeat(72), athlete)).toBeNull();
    expect(checkNewPassword("a".repeat(73), "a".repeat(73), athlete)).toMatch(/máximo 72/);
  });
  it("confirmação diferente", () => {
    expect(checkNewPassword("bolaquadrada", "bolaquadrado", athlete)).toMatch(/não estão iguais/);
  });
  it("não aceita o CPF, com ou sem máscara", () => {
    expect(checkNewPassword("52998224725", "52998224725", athlete)).toMatch(/CPF/);
    expect(checkNewPassword("529.982.247-25", "529.982.247-25", athlete)).toMatch(/CPF/);
  });
  it("não aceita a data de nascimento em formatos comuns", () => {
    for (const s of ["09032008", "20080309", "090308", "09/03/2008"]) {
      expect(checkNewPassword(s, s, athlete), s).toMatch(/data de nascimento/);
    }
  });
  it("não aceita pedaço longo do CPF (8+ dígitos)", () => {
    expect(checkNewPassword("98224725", "98224725", athlete)).toMatch(/CPF/);
  });
  it("número curto qualquer que não bate com nada passa", () => {
    expect(checkNewPassword("123456", "123456", athlete)).toBeNull();
  });
  it("senha provisória 'titans-' é recusada em qualquer caixa", () => {
    expect(checkNewPassword("titans-abc123", "titans-abc123", athlete)).toMatch(/diferente da provisória/);
    expect(checkNewPassword("TITANS-abc123", "TITANS-abc123", athlete)).toMatch(/provisória/);
  });
});

describe("athleteLoginSchema", () => {
  it("limpa a máscara do CPF", () => {
    expect(athleteLoginSchema.parse({ cpf: "529.982.247-25", password: "x" }).cpf).toBe("52998224725");
  });
  it("rejeita CPF curto e senha vazia", () => {
    expect(athleteLoginSchema.safeParse({ cpf: "123", password: "x" }).success).toBe(false);
    expect(athleteLoginSchema.safeParse({ cpf: "52998224725", password: "" }).success).toBe(false);
  });
});

describe("myDataSchema", () => {
  const ok = { phone: "(19) 99999-8888", email: "", emergency_name: "Maria", emergency_relationship: "", emergency_phone: "19 3333-4444" };
  it("e-mail vazio vira null e relação vazia vira null", () => {
    const r = myDataSchema.parse(ok);
    expect(r.email).toBeNull();
    expect(r.emergency_relationship).toBeNull();
  });
  it("e-mail vai para minúsculas", () => {
    expect(myDataSchema.parse({ ...ok, email: " Ana@Teste.COM " }).email).toBe("ana@teste.com");
  });
  it("telefone precisa de 10 dígitos de verdade (a máscara não conta)", () => {
    expect(myDataSchema.safeParse({ ...ok, phone: "(19) 9999" }).success).toBe(false);
    expect(myDataSchema.safeParse({ ...ok, emergency_phone: "abcdefghijkl" }).success).toBe(false);
  });
  it("e-mail inválido", () => {
    expect(myDataSchema.safeParse({ ...ok, email: "sem-arroba" }).success).toBe(false);
  });
});
