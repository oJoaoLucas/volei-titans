import { z } from "zod";
import { isValidCpf } from "@/lib/utils/format";

const UNIFORM_SIZES = ["PP", "P", "M", "G", "GG", "XG"] as const;

/** Campos da ficha do atleta — usado tanto no /inscricao público quanto no cadastro do admin. */
export const athleteFormSchema = z
  .object({
    full_name: z.string().trim().min(3, "Digite o nome completo"),
    birth_date: z.string().min(1, "Informe a data de nascimento"),
    phone: z.string().trim().min(10, "Telefone inválido"),
    email: z
      .union([z.string().trim().email("E-mail inválido"), z.literal("")])
      .optional()
      .transform((v) => (v ? v : null)),
    cpf: z
      .string()
      .trim()
      .refine((v) => isValidCpf(v), "CPF inválido"),
    profession: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v : null)),
    category_ids: z
      .array(z.string().uuid())
      .min(1, "Escolha pelo menos uma turma"),
    emergency_name: z.string().trim().min(2, "Informe o nome do contato de urgência"),
    emergency_relationship: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v : null)),
    emergency_phone: z.string().trim().min(10, "Telefone de urgência inválido"),
    continuous_med: z.boolean(),
    continuous_med_desc: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v : null)),
    drug_allergy: z.boolean(),
    drug_allergy_desc: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v : null)),
    disease: z.boolean(),
    disease_desc: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v : null)),
    uniform_size: z
      .union([z.enum(UNIFORM_SIZES), z.literal("")])
      .optional()
      .transform((v) => (v ? v : null)),
    fee_amount: z
      .union([z.coerce.number().positive("Valor da mensalidade inválido"), z.literal("")])
      .optional()
      .transform((v) => (typeof v === "number" ? v : null)),
    fee_due_day: z
      .union([z.coerce.number().int().min(1, "Dia de vencimento entre 1 e 28").max(28, "Dia de vencimento entre 1 e 28"), z.literal("")])
      .optional()
      .transform((v) => (typeof v === "number" ? v : null)),
    consent_lgpd: z.boolean(),
    consent_terms: z.boolean(),
    consent_image: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.continuous_med && !data.continuous_med_desc) {
      ctx.addIssue({
        code: "custom",
        path: ["continuous_med_desc"],
        message: "Diga qual medicamento",
      });
    }
    if (data.drug_allergy && !data.drug_allergy_desc) {
      ctx.addIssue({
        code: "custom",
        path: ["drug_allergy_desc"],
        message: "Diga a qual remédio tem alergia",
      });
    }
    if (data.disease && !data.disease_desc) {
      ctx.addIssue({
        code: "custom",
        path: ["disease_desc"],
        message: "Diga qual doença",
      });
    }
  });

/** No formulário público, os 3 consentimentos são obrigatórios. */
export const publicAthleteFormSchema = athleteFormSchema.superRefine((data, ctx) => {
  if (!data.consent_lgpd) {
    ctx.addIssue({ code: "custom", path: ["consent_lgpd"], message: "Obrigatório" });
  }
  if (!data.consent_terms) {
    ctx.addIssue({ code: "custom", path: ["consent_terms"], message: "Obrigatório" });
  }
  if (!data.consent_image) {
    ctx.addIssue({ code: "custom", path: ["consent_image"], message: "Obrigatório" });
  }
});

export type AthleteFormValues = z.infer<typeof athleteFormSchema>;

export const UNIFORM_SIZE_OPTIONS = UNIFORM_SIZES;

export const RELATIONSHIP_OPTIONS = ["Pai", "Mãe", "Cônjuge", "Filho(a)", "Irmão(ã)", "Amigo(a)", "Outro"] as const;

export function parseAthleteFormData(formData: FormData) {
  const bool = (name: string) => formData.get(name) === "on" || formData.get(name) === "true";
  return {
    full_name: String(formData.get("full_name") ?? ""),
    birth_date: String(formData.get("birth_date") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    cpf: String(formData.get("cpf") ?? ""),
    profession: String(formData.get("profession") ?? ""),
    category_ids: formData.getAll("category_ids").map(String),
    emergency_name: String(formData.get("emergency_name") ?? ""),
    emergency_relationship: String(formData.get("emergency_relationship") ?? ""),
    emergency_phone: String(formData.get("emergency_phone") ?? ""),
    continuous_med: bool("continuous_med"),
    continuous_med_desc: String(formData.get("continuous_med_desc") ?? ""),
    drug_allergy: bool("drug_allergy"),
    drug_allergy_desc: String(formData.get("drug_allergy_desc") ?? ""),
    disease: bool("disease"),
    disease_desc: String(formData.get("disease_desc") ?? ""),
    uniform_size: String(formData.get("uniform_size") ?? ""),
    fee_amount: String(formData.get("fee_amount") ?? "").replace(",", "."),
    fee_due_day: String(formData.get("fee_due_day") ?? ""),
    consent_lgpd: bool("consent_lgpd"),
    consent_terms: bool("consent_terms"),
    consent_image: bool("consent_image"),
  };
}
