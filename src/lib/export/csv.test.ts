import { describe, expect, it } from "vitest";
import { buildCsv } from "./csv";

const BOM = "﻿";

describe("buildCsv", () => {
  it("começa com BOM, separa por ; e quebra linha com CRLF", () => {
    expect(buildCsv(["a", "b"], [["1", 2]])).toBe(`${BOM}a;b\r\n1;2`);
  });

  it("escapa ponto e vírgula, aspas e quebra de linha", () => {
    const csv = buildCsv(["x"], [["a;b"], ['diz "oi"'], ["l1\nl2"]]);
    expect(csv).toContain('"a;b"');
    expect(csv).toContain('"diz ""oi"""');
    expect(csv).toContain('"l1\nl2"');
  });

  it("só cabeçalho quando não há linhas", () => {
    expect(buildCsv(["a"], [])).toBe(`${BOM}a`);
  });

  it("vírgula decimal não precisa de aspas (separador é ;)", () => {
    expect(buildCsv(["v"], [["1,5"]])).toBe(`${BOM}v\r\n1,5`);
  });

  it("zero numérico não vira vazio", () => {
    expect(buildCsv(["v"], [[0]])).toBe(`${BOM}v\r\n0`);
  });
});
