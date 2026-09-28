"use server";

import { redirect } from "next/navigation";
import { publicAthleteFormSchema, parseAthleteFormData } from "@/lib/validation/athlete";
import { createAthlete, findAthleteByCpf, updateAthletePhoto } from "@/lib/data/athletes";
import { uploadAthletePhoto } from "@/lib/storage/photos";
import { checkRateLimit, getClientIp, registerAttempt } from "@/lib/auth/rate-limit";
import { logAction } from "@/lib/data/audit";
import type { AthleteActionState } from "@/components/inscricao/AthleteForm";

const MAX_ATTEMPTS = 8;
const WINDOW_MINUTES = 60;

export async function publicSignupAction(
  _prev: AthleteActionState,
  formData: FormData
): Promise<AthleteActionState> {
  // honeypot: campo invisível que só um robô preencheria
  if (String(formData.get("website") ?? "").trim().length > 0) {
    redirect("/inscricao/recebido");
  }

  const ip = await getClientIp();
  const rateLimit = await checkRateLimit("signup_attempts", ip, {
    maxAttempts: MAX_ATTEMPTS,
    windowMinutes: WINDOW_MINUTES,
  });
  if (rateLimit.blocked) {
    return {
      error: `Muitos envios daqui. Aguarde ${rateLimit.retryAfterMinutes} minutos e tente de novo.`,
      ok: false,
    };
  }
  await registerAttempt("signup_attempts", ip);

  const raw = parseAthleteFormData(formData);
  const parsed = publicAthleteFormSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Confira os dados do formulário.", ok: false };
  }

  const existing = await findAthleteByCpf(parsed.data.cpf);
  if (existing) {
    return { error: "Esse CPF já tem cadastro. Fale com a comissão.", ok: false };
  }

  const athlete = await createAthlete(parsed.data, {
    source: "link",
    status: "pendente",
    withConsents: true,
  });

  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const path = await uploadAthletePhoto(athlete.id, photo);
    await updateAthletePhoto(athlete.id, path);
  }

  await logAction({
    actorName: "inscrição pública",
    action: "nova_inscricao",
    entity: "athletes",
    entityId: athlete.id,
  });

  redirect("/inscricao/recebido");
}
