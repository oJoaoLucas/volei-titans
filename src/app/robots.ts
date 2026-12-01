import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { SITE } from "@/lib/site/content";

const ROOT_HOST = new URL(SITE.url).hostname;

/**
 * Cada endereço tem o seu robots.txt:
 * - domínio raiz (site público): libera tudo, menos o painel, e aponta o sitemap;
 * - qualquer subdomínio (inscricao., painel., atleta.): o painel não aparece em buscador de jeito nenhum;
 *   a ficha de inscrição também fica de fora, o site público é a porta de entrada.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const requestHeaders = await headers();
  const host = (requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "")
    .split(",")[0]
    .trim()
    .toLowerCase()
    .split(":")[0];
  const isRoot = host === ROOT_HOST || host === `www.${ROOT_HOST}` || host === "localhost" || host === "";

  if (!isRoot) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/admin/", "/api/", "/atleta", "/atleta/"] }],
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
