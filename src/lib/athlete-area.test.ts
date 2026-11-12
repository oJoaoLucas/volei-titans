import { describe, expect, it } from "vitest";
import { ATHLETE_AREA_URL, accessMessage } from "./athlete-area";

describe("accessMessage", () => {
  it("atleta adulto: fala com ele e usa 'seu CPF'", () => {
    const m = accessMessage({ firstName: "Ana", password: "titans-abc", toGuardian: false });
    expect(m).toContain("Oi, Ana!");
    expect(m).toContain("seu CPF");
    expect(m).toContain("titans-abc");
    expect(m).toContain(ATHLETE_AREA_URL);
  });

  it("menor de idade: vai para o responsável e usa 'CPF dele(a)'", () => {
    const m = accessMessage({ firstName: "Davi", password: "titans-x", toGuardian: true });
    expect(m).toContain("área de Davi");
    expect(m).toContain("CPF dele(a)");
    expect(m).not.toContain("Oi, Davi!");
  });
});
