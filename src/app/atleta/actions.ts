"use server";

import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { checkRateLimit, getClientIp, registerAttempt } from "@/lib/auth/rate-limit";
import {
  createAthleteSession,
  destroyAthleteSession,
  getAthleteSession,
  requireAthleteSession,
} from "@/lib/auth/athlete-session";
import { checkAthletePassword, getAthleteLogin, markLogin, setOwnPassword } from "@/lib/data/athlete-logins";
import { normalize, updateMyData } from "@/lib/data/athlete-area";
import { findAthleteByCpf } from "@/lib/data/athletes";
import { logAction } from "@/lib/data/audit";
import { athleteLoginSchema, checkNewPassword, myDataSchema } from "@/lib/validation/athlete-area";

export type FormState = { error: string | null; ok?: boolean };

// mensagem única para CPF errado, senha errada ou acesso inexistente: não revela se o CPF está cadastrado
const GENERIC_ERROR = "CPF ou senha incorretos. Confira e tente de novo.";
// hash de uma senha qualquer: a resposta demora o mesmo tanto quando o CPF não existe
let dummyHash: string | null = null;
async function compareDummy(password: string) {
  dummyHash ??= await bcrypt.hash("titans-sem-acesso", 10);
  await bcrypt.compare(password, dummyHash);
}

/** O CPF não vai para a tabela de tentativas: guarda só um resumo embaralhado. */
function cpfKey(cpf: string) {
  const salt = process.env.SESSION_SECRET ?? "";
  return `atleta-cpf:${createHash("sha256").update(`${salt}:${cpf}`).digest("hex").slice(0, 24)}`;
}

function actor(fullName: string) {
  return `atleta: ${fullName.trim().split(/\s+/)[0]}`;
}

export async function athleteLoginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = athleteLoginSchema.safeParse({ cpf: formData.get("cpf") ?? "", password: formData.get("password") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? GENERIC_ERROR };
  const { cpf, password } = parsed.data;

  const ip = await getClientIp();
  const ipKey = `atleta-ip:${ip}`;
  const [byIp, byCpf] = await Promise.all([
    checkRateLimit("login_attempts", ipKey, { maxAttempts: 10, windowMinutes: 15 }),
    checkRateLimit("login_attempts", cpfKey(cpf), { maxAttempts: 5, windowMinutes: 15 }),
  ]);
  if (byIp.blocked || byCpf.blocked) {
    return { error: "Muitas tentativas erradas. Espere 15 minutos e tente de novo, ou fale com a comissão." };
  }

  const athlete = await findAthleteByCpf(cpf);
  const login = athlete ? await getAthleteLogin(athlete.id) : null;
  const kind = athlete && login && athlete.status === "ativo" ? await checkAthletePassword(login, password) : null;
  if (!athlete || !login || !kind) {
    if (!login) await compareDummy(password);
    await Promise.all([registerAttempt("login_attempts", ipKey), registerAttempt("login_attempts", cpfKey(cpf))]);
    return { error: GENERIC_ERROR };
  }

  const mustChange = kind === "provisoria" || login.must_change;
  await markLogin(athlete.id);
  await createAthleteSession(athlete.id, login.session_version, mustChange);
  await logAction({ actorName: actor(athlete.full_name), action: "atleta_entrou", entity: "athletes", entityId: athlete.id });
  redirect(mustChange ? "/atleta/nova-senha" : "/atleta");
}

export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await getAthleteSession();
  if (!session) redirect("/atleta/entrar");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const problem = checkNewPassword(password, confirm, session.athlete);
  if (problem) return { error: problem };

  await setOwnPassword(session.athlete.id, password);
  const login = await getAthleteLogin(session.athlete.id);
  // cookie novo, já sem a marca de "senha provisória"
  await createAthleteSession(session.athlete.id, login?.session_version ?? 0, false);
  await logAction({ actorName: actor(session.athlete.full_name), action: "atleta_criou_senha", entity: "athletes", entityId: session.athlete.id });
  redirect("/atleta?bem-vindo=1");
}

export async function athleteLogoutAction() {
  await destroyAthleteSession();
  redirect("/atleta/entrar");
}

export async function updateMyDataAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireAthleteSession();
  if (session.mustChange) redirect("/atleta/nova-senha");
  const parsed = myDataSchema.safeParse({
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    emergency_name: formData.get("emergency_name") ?? "",
    emergency_relationship: formData.get("emergency_relationship") ?? "",
    emergency_phone: formData.get("emergency_phone") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os campos." };

  await updateMyData(session.athlete.id, normalize(parsed.data));
  await logAction({ actorName: actor(session.athlete.full_name), action: "atleta_editou_dados", entity: "athletes", entityId: session.athlete.id });
  revalidatePath("/atleta");
  revalidatePath(`/admin/atletas/${session.athlete.id}`);
  return { error: null, ok: true };
}
