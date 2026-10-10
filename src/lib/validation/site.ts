import { z } from "zod";
import { GALLERY_TAGS } from "@/lib/types";

/**
 * Tira o código do post de um link do Instagram. Aceita /p/, /reel/ e /reels/, com ou sem o @ do
 * perfil no meio (instagram.com/voleititansararas/p/ABC123/) e com parâmetros (?igsh=...).
 */
export function parseInstagramUrl(raw: string): { shortcode: string; kind: "p" | "reel" } | null {
  const text = raw.trim();
  let url: URL;
  try {
    url = new URL(text.startsWith("http") ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (!/(^|\.)instagram\.com$/i.test(url.hostname)) return null;
  const match = url.pathname.match(/\/(p|reels?|tv)\/([A-Za-z0-9_-]{5,40})/);
  if (!match) return null;
  return { shortcode: match[2], kind: match[1] === "p" || match[1] === "tv" ? "p" : "reel" };
}

export const galleryTagsSchema = z.array(z.enum(GALLERY_TAGS)).max(GALLERY_TAGS.length);

export const galleryPhotoUpdateSchema = z.object({
  caption: z
    .string()
    .trim()
    .max(140, "Legenda com no máximo 140 caracteres.")
    .transform((v) => (v ? v : null)),
  tags: galleryTagsSchema,
  taken_on: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.")
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
});

export type GalleryPhotoUpdateInput = z.input<typeof galleryPhotoUpdateSchema>;
