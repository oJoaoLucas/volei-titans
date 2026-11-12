import { z } from "zod";

/** Entrar: CPF (com ou sem pontos) + senha. */
export const athleteLoginSchema = z.object({
  cpf: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length === 11, "Digite os 11 números do CPF"),
  password: z.string().min(1, "Digite a senha").max(200),
});

/**
 * Senha que o próprio atleta cria. Regras simples para quem usa no celular:
 * mínimo 6 caracteres; não pode ser o CPF, a data de nascimento nem começar com a provisória.
 */
export function checkNewPassword(
  password: string,
  confirm: string,
  athlete: { cpf: string; birth_date: string }
): string | null {
  if (password.length < 6) return "A senha precisa ter pelo menos 6 caracteres.";
  if (password.length > 72) return "A senha pode ter no máximo 72 caracteres.";
  if (password !== confirm) return "As duas senhas não estão iguais.";
  const digits = password.replace(/\D/g, "");
  const [y, m, d] = athlete.birth_date.split("-");
  const forbidden = [athlete.cpf, `${d}${m}${y}`, `${y}${m}${d}`, `${d}${m}${y.slice(2)}`];
  if (digits.length >= 6 && forbidden.some((f) => digits === f || (digits.length >= 8 && f.includes(digits)))) {
    return "Não use o CPF nem a data de nascimento como senha.";
  }
  if (/^titans-/i.test(password)) return "Crie uma senha sua, diferente da provisória.";
  return null;
}

/** O que o atleta pode corrigir sozinho nos próprios dados. */
export const myDataSchema = z.object({
  phone: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, "").length >= 10, "Telefone inválido"),
  email: z
    .string()
    .trim()
    .max(120)
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "E-mail inválido")
    .transform((v) => (v ? v.toLowerCase() : null)),
  emergency_name: z.string().trim().min(2, "Informe o nome do contato de urgência").max(120),
  emergency_relationship: z.string().trim().max(60).transform((v) => (v ? v : null)),
  emergency_phone: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, "").length >= 10, "Telefone de urgência inválido"),
});

export type MyDataInput = z.input<typeof myDataSchema>;
