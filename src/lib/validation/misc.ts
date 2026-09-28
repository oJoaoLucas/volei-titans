import { z } from "zod";

export const loginSchema = z.object({
  password: z.string().min(1, "Digite a senha"),
  actorName: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null)),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Digite o nome da categoria"),
  training_days: z.array(z.number().int().min(0).max(6)).default([]),
  training_time: z
    .string()
    .optional()
    .transform((v) => (v ? v : null)),
  active: z.boolean().default(true),
});

export const trainingSchema = z.object({
  date: z.string().min(1, "Escolha a data"),
  category_id: z
    .string()
    .nullish()
    .transform((v) => (v ? v : null)),
  notes: z
    .string()
    .trim()
    .nullish()
    .transform((v) => (v ? v : null)),
});

export const attendanceStatusSchema = z.enum(["presente", "faltou", "justificada"]);

export const settingsSchema = z.object({
  fee_amount: z.coerce.number().positive("Informe um valor válido"),
  due_day: z.coerce.number().int().min(1).max(28),
  min_attendance_pct: z.coerce.number().int().min(0).max(100),
});

export const paymentMethodSchema = z.enum(["pix", "dinheiro", "cartao"]);
