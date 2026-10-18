"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { publicAthleteFormSchema, parseAthleteFormData } from "@/lib/validation/athlete";
import { createAthlete, deleteAthlete, findAthleteByCpf, updateAthletePhoto } from "@/lib/data/athletes";
import { readAthletePhoto, uploadAthletePhoto } from "@/lib/storage/photos";
import { checkRateLimit, getClientIp, registerAttempt } from "@/lib/auth/rate-limit";
import { logAction } from "@/lib/data/audit";
import { notifyAdmins } from "@/lib/push";
import { listCategories } from "@/lib/data/categories";
import { createTrialRequest, findOpenTrialRequestByPhone } from "@/lib/data/trials";
import { parseTrialFormData, trialFormSchema } from "@/lib/validation/trial";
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

  const photo = await readAthletePhoto(formData);
  if (photo && "error" in photo) return { error: photo.error, ok: false };

  const existing = await findAthleteByCpf(parsed.data.cpf);
  if (existing?.status === "pendente") {
    return { error: "Esse CPF já tem uma inscrição esperando aprovação da comissão.", ok: false };
  }
  if (existing && existing.status !== "recusado") {
    return { error: "Esse CPF já tem cadastro. Fale com a comissão.", ok: false };
  }
  // inscrição recusada antes: quem tenta de novo faz uma inscrição nova, o registro antigo sai do caminho
  if (existing?.status === "recusado") {
    await deleteAthlete(existing.id);
    await logAction({ actorName: "inscrição pública", action: "reinscricao", entity: "athletes", entityId: existing.id });
  }

  const athlete = await createAthlete(parsed.data, {
    source: "link",
    status: "pendente",
    withConsents: true,
  });

  if (photo) {
    const path = await uploadAthletePhoto(athlete.id, photo);
    await updateAthletePhoto(athlete.id, path);
  }

  await logAction({
    actorName: "inscrição pública",
    action: "nova_inscricao",
    entity: "athletes",
    entityId: athlete.id,
  });

  // avisa o celular da comissão sem atrasar a resposta para quem se inscreveu
  const firstName = parsed.data.full_name.split(" ")[0];
  const chosen = new Set(parsed.data.category_ids);
  const turmas = (await listCategories()).filter((c) => chosen.has(c.id)).map((c) => c.name);
  const where = turmas.length > 0 ? `na turma ${turmas.join(" e ")}` : "no time";
  after(() =>
    notifyAdmins({ title: "Nova inscrição", body: `${firstName} quer entrar ${where}. Toque para conferir.`, url: "/admin/inscricoes" })
  );

  redirect("/inscricao/recebido");
}

/** Pedido de aula experimental: guarda nome, WhatsApp e turmas e a equipe chama depois. */
export async function publicTrialAction(
  _prev: AthleteActionState,
  formData: FormData
): Promise<AthleteActionState> {
  // honeypot: campo invisível que só um robô preencheria
  if (String(formData.get("website") ?? "").trim().length > 0) {
    redirect("/inscricao/experimental/recebido");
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

  const parsed = trialFormSchema.safeParse(parseTrialFormData(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Confira os dados do formulário.", ok: false };
  }

  // toque duplo no botão ou reenvio: se já tem pedido aberto com esse WhatsApp, não duplica
  const existing = await findOpenTrialRequestByPhone(parsed.data.phone);
  if (!existing) {
    const categories = await listCategories({ onlyActive: true });
    const activeIds = new Set(categories.map((c) => c.id));
    const trial = await createTrialRequest({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone,
      category_ids: parsed.data.category_ids.filter((id) => activeIds.has(id)),
    });
    await logAction({
      actorName: "inscrição pública",
      action: "pedido_experimental",
      entity: "trial_requests",
      entityId: trial.id,
    });
    const firstName = parsed.data.full_name.split(" ")[0];
    const wanted = new Set(parsed.data.category_ids.filter((id) => activeIds.has(id)));
    const turmas = categories.filter((c) => wanted.has(c.id)).map((c) => c.name);
    const where = turmas.length > 0 ? ` na turma ${turmas.join(" ou ")}` : "";
    after(() =>
      notifyAdmins({
        title: "Pedido de aula experimental",
        body: `${firstName} quer fazer uma aula experimental${where}. Toque para chamar.`,
        url: "/admin/experimentais",
      })
    );
  }

  redirect("/inscricao/experimental/recebido");
}
