import { describe, expect, it } from "vitest";
import { newsParagraphs, newsSlug } from "./news-slug";
import { cleanInstagramUrl, newsSchema } from "@/lib/validation/news";

describe("newsSlug", () => {
  it("tira acento, ordinal e pontuação", () => {
    expect(newsSlug("1ª Clínica de Vôlei Titans com Felipe Felix")).toBe("1a-clinica-de-volei-titans-com-felipe-felix");
    expect(newsSlug("O troféu veio pra casa: Titans 3 x 2 MANDIC")).toBe("o-trofeu-veio-pra-casa-titans-3-x-2-mandic");
  });
  it("nunca termina em hífen, mesmo cortado em 80 letras", () => {
    const slug = newsSlug("a".repeat(79) + " b c d");
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
  it("título sem letra nem número vira um endereço padrão", () => {
    expect(newsSlug("!!! ???")).toBe("noticia");
  });
});

describe("newsParagraphs", () => {
  it("separa por linha em branco e ignora sobras", () => {
    expect(newsParagraphs("Um.\n\nDois.\n \n\n  Três.  \n")).toEqual(["Um.", "Dois.", "Três."]);
  });
});

describe("link do Instagram", () => {
  it("aceita post e reel, com ou sem o nome da conta, e limpa o resto", () => {
    expect(cleanInstagramUrl("https://www.instagram.com/p/DfiGjwvmz4B/?igsh=abc")).toBe("https://www.instagram.com/p/DfiGjwvmz4B/");
    expect(cleanInstagramUrl("https://www.instagram.com/voleititansararas/reel/DfLaqcfOKRf/")).toBe(
      "https://www.instagram.com/reel/DfLaqcfOKRf/"
    );
  });
  it("recusa outro site e link de perfil", () => {
    expect(cleanInstagramUrl("https://exemplo.com/p/abc")).toBeNull();
    expect(cleanInstagramUrl("https://www.instagram.com/voleititansararas/")).toBeNull();
  });
});

describe("newsSchema", () => {
  const base = {
    title: "Torneio Neon Titans",
    summary: "Duas noites de torneio interno.",
    body: "Texto da notícia com mais de dez letras.",
    news_date: "2026-10-31",
    instagram_url: "",
    published: true,
  };
  it("aceita notícia sem link e devolve null no link", () => {
    const r = newsSchema.safeParse(base);
    expect(r.success && r.data.instagram_url).toBe(null);
  });
  it("recusa data que não existe e link que não é do Instagram", () => {
    expect(newsSchema.safeParse({ ...base, news_date: "2026-02-30" }).success).toBe(false);
    expect(newsSchema.safeParse({ ...base, instagram_url: "https://exemplo.com" }).success).toBe(false);
  });
});
