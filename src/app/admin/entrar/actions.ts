"use server";

import { redirect } from "next/navigation";
import { verifyAdminPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { checkRateLimit, getClientIp, registerAttempt } from "@/lib/auth/rate-limit";
import { logAction } from "@/lib/data/audit";
import { loginSchema } from "@/lib/validation/misc";

export type LoginState = { error: string | null };

const MAX_ATTEMPTS = 5;
const WINDOW_MINUTES = 15;

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    password: formData.get("password"),
    actorName: formData.get("actorName"),
  });
  if (!parsed.success) {
    return { error: "Digite a senha." };
  }

  const ip = await getClientIp();
  const rateLimit = await checkRateLimit("login_attempts", ip, {
    maxAttempts: MAX_ATTEMPTS,
    windowMinutes: WINDOW_MINUTES,
  });
  if (rateLimit.blocked) {
    return {
      error: `Muitas tentativas erradas. Aguarde ${rateLimit.retryAfterMinutes} minutos e tente de novo.`,
    };
  }

  const ok = await verifyAdminPassword(parsed.data.password);
  if (!ok) {
    await registerAttempt("login_attempts", ip);
    return { error: "Senha incorreta." };
  }

  const actorName = parsed.data.actorName ?? "admin";
  await createSession(actorName);
  await logAction({ actorName, action: "login", entity: "sessao" });

  redirect("/admin");
}
