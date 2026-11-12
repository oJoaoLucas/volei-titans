import { z } from "zod";
import { isRealDate } from "@/lib/utils/format";

export const NOTICE_KINDS = ["aviso", "lembrete", "reuniao"] as const;

/** Aviso, lembrete ou reunião do quadro da equipe. Data e hora são opcionais (hora só com data). */
export const noticeSchema = z
  .object({
    kind: z.enum(NOTICE_KINDS),
    title: z.string().trim().min(2, "Escreva o que você quer avisar").max(80, "Título muito longo (máximo 80 letras)"),
    body: z.string().trim().max(500, "Detalhe muito longo (máximo 500 letras)").optional(),
    event_date: z.union([z.string().refine(isRealDate, "Data inválida"), z.literal("")]).optional(),
    event_time: z.union([z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida"), z.literal("")]).optional(),
  })
  .refine((v) => !v.event_time || v.event_date, { message: "Escolha a data para usar a hora", path: ["event_date"] });

export type NoticeInput = z.input<typeof noticeSchema>;
