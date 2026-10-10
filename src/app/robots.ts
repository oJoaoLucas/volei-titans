import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site/content";

// O painel não deve aparecer em buscadores; a inscrição pública pode.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/admin/"] }],
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
