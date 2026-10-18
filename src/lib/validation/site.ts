import { z } from "zod";
import { GALLERY_TAGS } from "@/lib/types";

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
