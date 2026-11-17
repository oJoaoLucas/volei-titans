/** "1ª Clínica de Vôlei Titans" vira "1a-clinica-de-volei-titans" (endereço da notícia). */
export function newsSlug(title: string): string {
  const slug = title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ªº]/g, (c) => (c === "ª" ? "a" : "o"))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return slug.length >= 3 ? slug : "noticia";
}

/** Texto da notícia em parágrafos: uma linha em branco separa um do outro. */
export function newsParagraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
