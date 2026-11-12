import { describe, expect, it } from "vitest";
import { lockState, pickOwner, type Presence } from "./edit-lock";

const p = (session: string, since: number, tookOver?: boolean): Presence => ({ session, who: "Admin", device: "no computador", since, tookOver });

describe("pickOwner", () => {
  it("lista vazia não tem dono", () => {
    expect(pickOwner([])).toBeNull();
  });

  it("sem takeover, quem abriu primeiro manda", () => {
    expect(pickOwner([p("b", 200), p("a", 100), p("c", 300)])?.session).toBe("a");
  });

  it("quem assumiu à força vale mais que quem abriu antes", () => {
    expect(pickOwner([p("a", 100), p("b", 500, true)])?.session).toBe("b");
  });

  it("entre vários que assumiram, vale o último", () => {
    expect(pickOwner([p("a", 100, true), p("b", 300, true), p("c", 200, true)])?.session).toBe("b");
  });

  it("empate de horário desempata pela sessão, em qualquer ordem da lista", () => {
    const x = [p("zz", 100), p("aa", 100)];
    expect(pickOwner(x)?.session).toBe("aa");
    expect(pickOwner([...x].reverse())?.session).toBe("aa");
  });

  it("empate entre quem assumiu também é determinístico", () => {
    const x = [p("m", 100, true), p("b", 100, true)];
    expect(pickOwner(x)?.session).toBe("b");
    expect(pickOwner([...x].reverse())?.session).toBe("b");
  });

  it("não altera a lista recebida", () => {
    const x = [p("b", 200), p("a", 100)];
    pickOwner(x);
    expect(x.map((i) => i.session)).toEqual(["b", "a"]);
  });
});

describe("lockState", () => {
  it("sem ninguém na lista está livre", () => {
    expect(lockState([], "eu")).toEqual({ state: "livre", owner: null });
  });

  it("sou o dono quando abri primeiro", () => {
    expect(lockState([p("eu", 1), p("outro", 2)], "eu").state).toBe("dono");
  });

  it("é de outro quando alguém abriu antes", () => {
    const r = lockState([p("eu", 5), p("outro", 2)], "eu");
    expect(r.state).toBe("de_outro");
    expect(r.owner?.session).toBe("outro");
  });

  it("perco a trava quando o outro assume", () => {
    expect(lockState([p("eu", 1), p("outro", 9, true)], "eu").state).toBe("de_outro");
  });
});
