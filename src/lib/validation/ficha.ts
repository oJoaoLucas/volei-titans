import { z } from "zod";
import { CRITERION_KEYS, POSITIONS } from "@/lib/ficha/fundamentos";
import { FAT_METHODS, INPUT_FIELDS, type InputKey } from "@/lib/ficha/medidas";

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

/** Cada medida: vazia (null) ou um número dentro do que é possível para um adulto. */
const measureFields = Object.fromEntries(
  INPUT_FIELDS.map((f) => [
    f.key,
    z
      .number({ error: `${f.label}: digite só o número (ex.: ${f.unit === "kg" ? "78,5" : "180"})` })
      .min(f.min, `${f.label} parece errado: o mínimo é ${f.min} ${f.unit}`)
      .max(f.max, `${f.label} parece errado: o máximo é ${f.max} ${f.unit}`)
      .nullable(),
  ])
) as Record<InputKey, z.ZodNullable<z.ZodNumber>>;

/** O que o formulário de medidas físicas manda para a server action (números já convertidos). */
export const measurementSchema = z
  .object({
    measured_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha a data da medição"),
    body_fat_method: z.enum(FAT_METHODS).nullable(),
    notes: z
      .string()
      .trim()
      .max(500, "As observações passam de 500 caracteres")
      .transform((v) => (v ? v : null)),
    ...measureFields,
  })
  .refine((m) => INPUT_FIELDS.some((f) => m[f.key] !== null), "Preencha pelo menos uma medida");

export type MeasurementInput = z.input<typeof measurementSchema>;
export type MeasurementValues = z.output<typeof measurementSchema>;
