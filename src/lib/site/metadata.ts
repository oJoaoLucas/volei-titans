import type { Metadata } from "next";

/** Descrição padrão do site: layout e landing usam a mesma. */
export const SITE_DESCRIPTION =
  "Associação Esportiva Titans Araras: treinos de vôlei para adultos, feminino e masculino, 18+ e 30+, e Titans Teens de 12 a 15 anos, com professor. Agende sua aula experimental.";

/**
 * Metadados de uma rota pública. Não define `openGraph` de propósito: o objeto de uma página
 * substitui o do layout inteiro e levaria junto a imagem de compartilhamento herdada. Sem ele,
 * o Next monta og:title e og:description a partir de `title` e `description`.
 * Sem `title`, a rota herda o título padrão do layout.
 */
export function pageMetadata({
  title,
  description,
  path,
  noindex = false,
}: {
  title?: string;
  description: string;
  path: string;
  noindex?: boolean;
}): Metadata {
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    // página sem conteúdo (ex.: coleção sem fotos) não deve entrar no buscador
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
