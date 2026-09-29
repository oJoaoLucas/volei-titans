import type { MetadataRoute } from "next";

// O painel não deve aparecer em buscadores; a inscrição pública pode.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/admin/"] }],
  };
}
