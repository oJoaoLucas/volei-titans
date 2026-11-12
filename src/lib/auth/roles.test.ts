import { describe, expect, it } from "vitest";
import { canAccess, isRole, seesMoney, seesTeam, type Role } from "./roles";

describe("isRole", () => {
  it("aceita só os três papéis", () => {
    expect(isRole("admin")).toBe(true);
    expect(isRole("comissao")).toBe(true);
    expect(isRole("financeiro")).toBe(true);
    expect(isRole("Admin")).toBe(false);
    expect(isRole("")).toBe(false);
    expect(isRole(undefined)).toBe(false);
    expect(isRole(null)).toBe(false);
    expect(isRole(1)).toBe(false);
  });
});

describe("seesMoney / seesTeam", () => {
  it("dinheiro: admin e financeiro, nunca comissão", () => {
    expect(seesMoney("admin")).toBe(true);
    expect(seesMoney("financeiro")).toBe(true);
    expect(seesMoney("comissao")).toBe(false);
  });
  it("time: admin e comissão, nunca financeiro", () => {
    expect(seesTeam("admin")).toBe(true);
    expect(seesTeam("comissao")).toBe(true);
    expect(seesTeam("financeiro")).toBe(false);
  });
});

describe("canAccess", () => {
  it("admin acessa qualquer rota, até as desconhecidas", () => {
    expect(canAccess("admin", "/admin/historico")).toBe(true);
    expect(canAccess("admin", "/admin/rota-que-nao-existe")).toBe(true);
  });

  it("Início é de todos, com ou sem barra final", () => {
    for (const r of ["admin", "comissao", "financeiro"] as Role[]) {
      expect(canAccess(r, "/admin")).toBe(true);
      expect(canAccess(r, "/admin/")).toBe(true);
    }
  });

  it("financeiro não vê saúde, chamada, avaliações nem histórico", () => {
    for (const path of ["/admin/saude", "/admin/chamada", "/admin/avaliacoes", "/admin/avaliacoes/123", "/admin/historico", "/admin/agenda"]) {
      expect(canAccess("financeiro", path), path).toBe(false);
    }
  });

  it("comissão não vê dinheiro", () => {
    for (const path of ["/admin/mensalidades", "/admin/gastos", "/admin/entradas", "/admin/patrocinadores", "/admin/prestacao-contas", "/admin/financeiro/comprovantes", "/admin/exportar/mensalidades"]) {
      expect(canAccess("comissao", path), path).toBe(false);
    }
  });

  it("financeiro vê dinheiro", () => {
    expect(canAccess("financeiro", "/admin/mensalidades")).toBe(true);
    expect(canAccess("financeiro", "/admin/gastos/novo")).toBe(true);
    expect(canAccess("financeiro", "/admin/exportar/mensalidades")).toBe(true);
  });

  it("histórico é só do admin", () => {
    expect(canAccess("comissao", "/admin/historico")).toBe(false);
  });

  it("vale o prefixo mais longo: atletas/novo é do time, atletas é de todos", () => {
    expect(canAccess("financeiro", "/admin/atletas")).toBe(true);
    expect(canAccess("financeiro", "/admin/atletas/novo")).toBe(false);
    expect(canAccess("comissao", "/admin/atletas/novo")).toBe(true);
    expect(canAccess("financeiro", "/admin/exportar/atletas")).toBe(true);
    expect(canAccess("financeiro", "/admin/exportar")).toBe(true);
  });

  it("abas internas do atleta (saúde, anamnese, editar...) só para o time", () => {
    for (const aba of ["saude", "anamnese", "avaliacoes", "atestado", "assinatura", "exportar-dados", "editar"]) {
      expect(canAccess("financeiro", `/admin/atletas/abc-123/${aba}`), aba).toBe(false);
      expect(canAccess("comissao", `/admin/atletas/abc-123/${aba}`), aba).toBe(true);
    }
    expect(canAccess("financeiro", "/admin/atletas/abc-123/saude/detalhe")).toBe(false);
  });

  it("página do atleta sem aba continua liberada para o financeiro", () => {
    expect(canAccess("financeiro", "/admin/atletas/abc-123")).toBe(true);
  });

  it("exportações da ficha, presença e aniversariantes são do time", () => {
    for (const e of ["ficha", "presenca", "aniversariantes"]) {
      expect(canAccess("financeiro", `/admin/exportar/${e}`), e).toBe(false);
      expect(canAccess("comissao", `/admin/exportar/${e}`), e).toBe(true);
    }
  });

  it("prefixo parecido não vaza: /admin/saudeX não é /admin/saude", () => {
    expect(canAccess("comissao", "/admin/saude-extra")).toBe(false);
    expect(canAccess("financeiro", "/admin/gastosX")).toBe(false);
  });

  it("rota desconhecida é negada para quem não é admin", () => {
    expect(canAccess("comissao", "/admin/segredo")).toBe(false);
    expect(canAccess("financeiro", "/admin/segredo")).toBe(false);
  });

  it("login e logout são liberados", () => {
    expect(canAccess("financeiro", "/admin/entrar")).toBe(true);
    expect(canAccess("comissao", "/admin/sair")).toBe(true);
  });
});
