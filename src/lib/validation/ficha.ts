import { z } from "zod";
import { CRITERION_KEYS, POSITIONS } from "@/lib/ficha/fundamentos";

/** O que o formulário da ficha técnica manda para a server action. */
export const evaluationSchema = z.object({
  evaluated_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha a data da avaliação"),
  evaluator_athlete_id: z.string().uuid().nullable(),
  position: z.enum(POSITIONS).nullable(),
  notes: z
    .string()
    .trim()
    .max(1000, "As observações passam de 1000 caracteres")
    .transform((v) => (v ? v : null)),
  scores: z
    .array(
      z.object({
        criterion_key: z.string().refine((k) => CRITERION_KEYS.has(k), "Critério desconhecido"),
        score: z.number().int().min(0).max(10),
      })
    )
    .min(1, "Dê nota pelo menos em um critério")
    .refine((list) => new Set(list.map((s) => s.criterion_key)).size === list.length, "Critério repetido"),
});

export type EvaluationInput = z.input<typeof evaluationSchema>;
export type EvaluationValues = z.output<typeof evaluationSchema>;
