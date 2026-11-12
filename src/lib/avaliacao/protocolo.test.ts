import { describe, expect, it } from "vitest";
import {
  TEST, TESTS, best, compare, computeIndicators, fmt, indicatorMeta, mean, percentile, round, skillAverage, type Attempt,
} from "./protocolo";

const att = (...values: (number | null)[]): Attempt[] => values.map((value, i) => ({ attempt: i + 1, value, not_done_reason: null }));

describe("TESTS (consistência do protocolo)", () => {
  it("chaves únicas", () => {
    expect(new Set(TESTS.map((t) => t.key)).size).toBe(TESTS.length);
  });
  it("tempos: menor é melhor; saltos e distâncias: maior é melhor", () => {
    expect(TEST.agility_dir.higherIsBetter).toBe(false);
    expect(TEST.vel10.higherIsBetter).toBe(false);
    expect(TEST.cmj.higherIsBetter).toBe(true);
  });
});

describe("best", () => {
  it("maior valor quando maior é melhor", () => {
    expect(best(TEST.cmj, att(30, 35.5, 33))).toBe(35.5);
  });
  it("menor tempo quando menor é melhor", () => {
    expect(best(TEST.agility_dir, att(5.1, 4.9, 5.0))).toBe(4.9);
  });
  it("ignora tentativas não feitas (null)", () => {
    expect(best(TEST.cmj, att(null, 30, null))).toBe(30);
  });
  it("sem tentativa válida devolve null", () => {
    expect(best(TEST.cmj, [])).toBeNull();
    expect(best(TEST.cmj, att(null, null))).toBeNull();
  });
  it("zero é um valor válido, não ausência", () => {
    expect(best(TEST.prancha, att(0))).toBe(0);
  });
});

describe("round / skillAverage / mean", () => {
  it("round", () => {
    expect(round(1.005, 2)).toBe(1);
    expect(round(2.345, 1)).toBe(2.3);
    expect(round(-1.26, 1)).toBe(-1.3);
  });
  it("skillAverage: lista vazia é null, não NaN", () => {
    expect(skillAverage([])).toBeNull();
    expect(skillAverage([3, 2, 2])).toBe(2.33);
    expect(skillAverage([0, 0])).toBe(0);
  });
  it("mean ignora null e undefined", () => {
    expect(mean([1, null, 2, undefined])).toBe(1.5);
    expect(mean([null, undefined])).toBeNull();
    expect(mean([])).toBeNull();
    expect(mean([0, 0])).toBe(0);
  });
});

describe("computeIndicators", () => {
  const base = {
    altura: att(170), massa: att(70), alcance_1: att(220), alcance_2: att(225),
    alc_bloqueio: att(280, 285, 283), alc_ataque: att(300, 305),
  };

  it("IMC com altura em cm", () => {
    expect(computeIndicators(base, {}, {}).imc).toBe(24.2);
  });
  it("IMC fica null se faltar altura ou massa", () => {
    expect(computeIndicators({ massa: att(70) }, {}, {}).imc).toBeNull();
    expect(computeIndicators({ altura: att(170) }, {}, {}).imc).toBeNull();
    expect(computeIndicators({ altura: att(0), massa: att(70) }, {}, {}).imc).toBeNull();
  });
  it("salto de bloqueio: melhor alcance menos o alcance em pé de 2 braços", () => {
    expect(computeIndicators(base, {}, {}).salto_bloqueio).toBe(60);
  });
  it("sem alcance de 2 braços usa o de 1 braço", () => {
    const sem = { ...base, alcance_2: [] as Attempt[] };
    expect(computeIndicators(sem, {}, {}).salto_bloqueio).toBe(65);
  });
  it("salto de ataque usa o alcance de 1 braço", () => {
    expect(computeIndicators(base, {}, {}).salto_ataque).toBe(85);
  });
  it("saltos ficam null se faltar o alcance de bloqueio/ataque", () => {
    const out = computeIndicators({ alcance_1: att(220) }, {}, {});
    expect(out.salto_bloqueio).toBeNull();
    expect(out.salto_ataque).toBeNull();
  });
  it("média técnica = média das médias dos fundamentos que têm nota", () => {
    const out = computeIndicators({}, { saque: [3, 3], recepcao: [1, 2] }, {});
    expect(out.media_saque).toBe(3);
    expect(out.media_recepcao).toBe(1.5);
    expect(out.media_ataque).toBeNull();
    expect(out.media_tecnica).toBe(2.25);
  });
  it("média tática ignora critérios não avaliados", () => {
    expect(computeIndicators({}, {}, { decisao: 4, leitura: 5 }).media_tatica).toBe(4.5);
    expect(computeIndicators({}, {}, {}).media_tatica).toBeNull();
  });
  it("tudo vazio dá tudo null sem estourar", () => {
    const out = computeIndicators({}, {}, {});
    expect(Object.values(out).every((v) => v === null)).toBe(true);
  });
});

describe("indicatorMeta", () => {
  it("teste, derivado, média de fundamento e desconhecido", () => {
    expect(indicatorMeta("cmj").unit).toBe("cm");
    expect(indicatorMeta("imc").neutral).toBe(true);
    expect(indicatorMeta("media_saque").name).toBe("Média de saque");
    expect(indicatorMeta("zzz")).toMatchObject({ name: "zzz", mdc: null, higherIsBetter: true });
  });
});

describe("compare", () => {
  it("faltando um dos lados devolve null", () => {
    expect(compare("cmj", null, 30)).toBeNull();
    expect(compare("cmj", 30, undefined)).toBeNull();
  });
  it("mudança menor que o mdc é 'sem mudança' (erro de medida)", () => {
    expect(compare("cmj", 32, 30)?.status).toBe("sem_mudanca");
  });
  it("mudança igual ao mdc já conta", () => {
    expect(compare("cmj", 33, 30)?.status).toBe("melhorou");
    expect(compare("cmj", 27, 30)?.status).toBe("piorou");
  });
  it("tempo: diminuir é melhorar; respeita o mdc de 0,1 s", () => {
    expect(compare("agility_dir", 4.5, 4.62)?.status).toBe("melhorou");
    expect(compare("agility_dir", 4.5, 4.55)?.status).toBe("sem_mudanca");
    expect(compare("agility_dir", 4.7, 4.5)?.status).toBe("piorou");
    expect(compare("agility_dir", 4.5, 4.6)?.status).toBe("melhorou");
  });
  it("sem mdc (prancha) só indica tendência", () => {
    expect(compare("prancha", 61, 60)?.status).toBe("tendencia_melhor");
    expect(compare("prancha", 59, 60)?.status).toBe("tendencia_pior");
  });
  it("diferença zero é sempre 'sem mudança'", () => {
    expect(compare("prancha", 60, 60)?.status).toBe("sem_mudanca");
  });
  it("medida do corpo não julga: 'mudou' ou 'sem mudança'", () => {
    expect(compare("altura", 171, 170)?.status).toBe("mudou");
    expect(compare("altura", 170.5, 170)?.status).toBe("sem_mudanca");
    expect(compare("massa", 68, 70)?.status).toBe("mudou");
  });
  it("percentual e base zero", () => {
    expect(compare("cmj", 33, 30)).toMatchObject({ diff: 3, pct: 10 });
    expect(compare("prancha", 10, 0)?.pct).toBeNull();
  });
  it("percentual usa o módulo da base", () => {
    expect(compare("cmj", 36, 30)?.pct).toBe(20);
  });
});

describe("percentile", () => {
  it("grupo pequeno (menos de 3) não tem percentil", () => {
    expect(percentile("cmj", 30, [20, 40])).toBeNull();
  });
  it("valor nulo ou medida neutra não tem percentil", () => {
    expect(percentile("cmj", null, [1, 2, 3])).toBeNull();
    expect(percentile("altura", 170, [160, 170, 180])).toBeNull();
  });
  it("maior é melhor", () => {
    expect(percentile("cmj", 50, [20, 30, 40])).toBe(100);
    expect(percentile("cmj", 10, [20, 30, 40])).toBe(0);
    expect(percentile("cmj", 30, [20, 30, 40])).toBe(50);
  });
  it("tempo: menor é melhor (inverte o sentido)", () => {
    expect(percentile("agility_dir", 4.0, [4.5, 5.0, 5.5])).toBe(100);
    expect(percentile("agility_dir", 6.0, [4.5, 5.0, 5.5])).toBe(0);
    expect(percentile("agility_dir", 5.0, [4.5, 5.0, 5.5])).toBe(50);
  });
});

describe("fmt", () => {
  it("vírgula decimal e unidade", () => {
    expect(fmt("cmj", 35.2)).toBe("35,2 cm");
    expect(fmt("agility_dir", 4.5)).toBe("4,50 s");
    expect(fmt("prancha", 90)).toBe("90 s");
  });
  it("médias 'de 3' não repetem a unidade", () => {
    expect(fmt("media_tecnica", 2.5)).toBe("2,50");
  });
  it("nulo vira traço", () => {
    expect(fmt("cmj", null)).toBe("-");
    expect(fmt("cmj", undefined)).toBe("-");
  });
});
