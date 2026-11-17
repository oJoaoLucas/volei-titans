import type { MetadataRoute } from "next";
import { listPublicGallery } from "@/lib/data/gallery";
import { listPublicNews } from "@/lib/data/news";
import { SITE } from "@/lib/site/content";
import { GALLERY_TAGS } from "@/lib/types";

// Fotos entram e saem pelo painel; sem isso o sitemap ficaria congelado no último deploy.
export const revalidate = 3600;

/**
 * Só o site público do domínio raiz: landing, novidades, galeria e as coleções que têm foto.
 * A ficha de inscrição e o painel moram em subdomínios próprios e ficam de fora.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [photos, news] = await Promise.all([listPublicGallery(), listPublicNews()]);
  const tagsWithPhotos = GALLERY_TAGS.filter((tag) => photos.some((photo) => photo.tags.includes(tag)));

  return [
    { url: `${SITE.url}/` },
    { url: `${SITE.url}/novidades` },
    ...news.map((n) => ({ url: `${SITE.url}/novidades/${n.slug}` })),
    { url: `${SITE.url}/galeria` },
    ...tagsWithPhotos.map((tag) => ({ url: `${SITE.url}/galeria/${tag}` })),
    { url: `${SITE.url}/privacidade` },
    { url: `${SITE.url}/termos` },
  ];
}
