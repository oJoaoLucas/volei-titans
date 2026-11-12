import "server-only";
import bcrypt from "bcryptjs";
import type { Role } from "@/lib/auth/roles";

/** Hash bcrypt de cada login (a senha em si não fica guardada em lugar nenhum). Sem hash, o login não existe. */
const HASH_VAR: Record<Role, string> = {
  admin: "ADMIN_PASSWORD_HASH",
  comissao: "COMISSAO_PASSWORD_HASH",
  financeiro: "FINANCEIRO_PASSWORD_HASH",
};

// hash válido de uma senha qualquer: quando o login não existe, a conta leva o mesmo tempo
const DUMMY_HASH = "$2b$12$PuSHLvbkubwOuIc8jEGq0uE6QLhYdOX/gn8mh9fvjVfOHlZj6ReDO";

/**
 * Confere a senha do usuário escolhido na tela de login (igual ao sistema do Jura: cada pessoa
 * escolhe quem é e só entra com a senha daquele usuário). Assim uma senha nunca abre outro papel.
 */
export async function checkRolePassword(role: Role, password: string): Promise<boolean> {
  if (!process.env.ADMIN_PASSWORD_HASH) throw new Error("Falta a variável ADMIN_PASSWORD_HASH no .env.local");
  const hash = process.env[HASH_VAR[role]];
  const ok = await bcrypt.compare(password, hash || DUMMY_HASH);
  return !!hash && ok;
}
