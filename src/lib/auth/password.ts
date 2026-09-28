import "server-only";
import bcrypt from "bcryptjs";

/** Compara a senha digitada com o hash guardado em ADMIN_PASSWORD_HASH. */
export async function verifyAdminPassword(password: string): Promise<boolean> {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (!hash) {
    throw new Error("Falta a variável ADMIN_PASSWORD_HASH no .env.local");
  }
  return bcrypt.compare(password, hash);
}
