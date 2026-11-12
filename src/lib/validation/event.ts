import { z } from "zod";
import { isRealDate } from "@/lib/utils/format";

/** Evento da agenda: data e local obrigatórios; hora e informações adicionais opcionais. */
export const eventSchema = z.object({
  title: z.string().trim().min(2, "Escreva o nome do evento").max(80, "Nome muito longo (máximo 80 letras)"),
  event_date: z.string().refine(isRealDate, "Escolha a data"),
  event_time: z.union([z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida"), z.literal("")]).optional(),
  location: z.string().trim().min(2, "Escreva o local").max(160, "Local muito longo (máximo 160 letras)"),
  city: z.string().trim().min(2, "Escreva a cidade").max(60, "Cidade muito longa"),
  notes: z.string().trim().max(1000, "Informações muito longas (máximo 1000 letras)").optional(),
});

export type EventInput = z.input<typeof eventSchema>;
