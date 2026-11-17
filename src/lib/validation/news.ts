import { z } from "zod";
import { isRealDate } from "@/lib/utils/format";

/** Só link de post ou reel do Instagram; o que vier depois do código (?igsh=...) é descartado. */
const INSTAGRAM_POST = /^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(p|reel)\/([\w-]+)/i;

export function cleanInstagramUrl(value: string): string | null {
  const m = INSTAGRAM_POST.exec(value.trim());
  return m ? `https://www.instagram.com/${m[1].toLowerCase()}/${m[2]}/` : null;
}

export const newsSchema = z.object({
  title: z.string().trim().min(4, "Escreva um título.").max(110, "Título com no máximo 110 caracteres."),
  summary: z
    .string()
    .trim()
    .min(10, "Escreva um resumo de uma ou duas frases.")
    .max(240, "Resumo com no máximo 240 caracteres."),
  body: z.string().trim().min(10, "Escreva o texto da notícia.").max(4000, "Texto com no máximo 4000 caracteres."),
  news_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha a data.")
    .refine(isRealDate, "Essa data não existe."),
  instagram_url: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return null;
      const clean = cleanInstagramUrl(v);
      if (!clean) {
        ctx.addIssue({ code: "custom", message: "Cole o link de um post ou reel do Instagram." });
        return z.NEVER;
      }
      return clean;
    }),
  published: z.boolean(),
});

export type NewsInput = z.input<typeof newsSchema>;
