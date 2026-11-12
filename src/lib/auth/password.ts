import "server-only";
import bcrypt from "bcryptjs";
import type { Role } from "@/lib/auth/roles";

/** Compara a senha digitada com o hash guardado em ADMIN_PASSWORD_HASH. */
export async function verifyAdminPassword(password: string): Promise<boolean> {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (!hash) {
    throw new Error("Falta a variável ADMIN_PASSWORD_HASH no .env.local");
  }
  return bcrypt.compare(password, hash);
}

/**
 * Descobre o papel pela senha: cada login tem a sua (hash bcrypt nas variáveis abaixo; a senha
 * em si não fica guardada em lugar nenhum). Confere as três sempre, para o tempo de resposta não
 * entregar qual delas existe. Sem hash configurado, aquele login simplesmente não existe.
 */
export async function roleForPassword(password: string): Promise<Role | null> {
  const hashes: [Role, string | undefined][] = [
    ["admin", process.env.ADMIN_PASSWORD_HASH],
    ["comissao", process.env.COMISSAO_PASSWORD_HASH],
    ["financeiro", process.env.FINANCEIRO_PASSWORD_HASH],
  ];
  if (!hashes[0][1]) throw new Error("Falta a variável ADMIN_PASSWORD_HASH no .env.local");
  const results = await Promise.all(hashes.map(([, h]) => (h ? bcrypt.compare(password, h) : Promise.resolve(false))));
  const i = results.findIndex(Boolean);
  return i === -1 ? null : hashes[i][0];
}
