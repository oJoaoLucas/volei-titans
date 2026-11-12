import { z } from "zod";
import { isRealDate } from "@/lib/utils/format";

export const TRIAL_STATUSES = ["novo", "agendada", "compareceu", "desistiu"] as const;

/** Pedido de aula experimental: só o mínimo para a equipe conseguir chamar a pessoa. */
export const trialFormSchema = z.object({
  full_name: z.string().trim().min(3, "Digite seu nome completo"),
  phone: z
    .string()
    .trim()
    .refine((v) => {
      const digits = v.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 11;
    }, "Telefone inválido, coloque o DDD"),
  category_ids: z.array(z.string().uuid()),
  consent_contact: z.boolean().refine((v) => v, "Marque a autorização para a equipe poder chamar você"),
});

export function parseTrialFormData(formData: FormData) {
  return {
    full_name: String(formData.get("full_name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    category_ids: formData.getAll("category_ids").map(String),
    consent_contact: formData.get("consent_contact") === "on" || formData.get("consent_contact") === "true",
  };
}

export const trialScheduleSchema = z.object({
  date: z.string().refine(isRealDate, "Escolha a data da aula"),
  note: z.string().trim().max(500, "Anotação muito longa").optional(),
});

export const trialStatusSchema = z.enum(TRIAL_STATUSES);
