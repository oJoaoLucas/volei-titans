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
 * Aceita o hash do jeito que costuma ser colado na Vercel por engano: com espaço ou quebra de linha,
 * entre aspas, com "NOME=" na frente ou com a barra do .env.local antes do $ (\\$2b\\$...).
 * Se mesmo assim não parecer um hash bcrypt, avisa no log (sem mostrar o valor) e o login não abre.
 */
function cleanHash(role: Role, raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const hash = raw
    .trim()
    .replace(/^[A-Z_]+_PASSWORD_HASH\s*=\s*/, "")
    .replace(/^["']|["']$/g, "")
    .replace(/\\\$/g, "$")
    .trim();
  if (!/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hash)) {
    // nunca mostrar nem um pedaço do valor: se alguém colou a senha em vez do hash, ela vazaria no log
    console.warn(`[login] ${HASH_VAR[role]} não é um hash bcrypt (tamanho ${hash.length}; o certo tem 60 e começa com $2b$). Cole o hash, não a senha.`);
    return undefined;
  }
  return hash;
}

/**
 * Confere a senha do usuário escolhido na tela de login (igual ao sistema do Jura: cada pessoa
 * escolhe quem é e só entra com a senha daquele usuário). Assim uma senha nunca abre outro papel.
 */
export async function checkRolePassword(role: Role, password: string): Promise<boolean> {
  if (!process.env.ADMIN_PASSWORD_HASH) throw new Error("Falta a variável ADMIN_PASSWORD_HASH no .env.local");
  const hash = cleanHash(role, process.env[HASH_VAR[role]]);
  const ok = await bcrypt.compare(password, hash || DUMMY_HASH);
  return !!hash && ok;
}
