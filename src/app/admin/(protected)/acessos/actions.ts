"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { logAction } from "@/lib/data/audit";
import { getAthlete } from "@/lib/data/athletes";
import { issueTempPassword, revokeAccess } from "@/lib/data/athlete-logins";
import { accessMessage } from "@/lib/athlete-area";
import { calculateAge, phoneToWhatsappDigits } from "@/lib/utils/format";

export type IssuedAccess =
  | { ok: true; password: string; expiresAt: string; whatsappUrl: string; message: string; recipient: string }
  | { ok: false; error: string };

/**
 * Gera a senha provisória (a anterior para de valer e as sessões abertas caem) e devolve a mensagem
 * pronta. A senha em texto só existe nesta resposta: não vai para o histórico nem para o banco.
 */
export async function generateAccessAction(athleteId: string): Promise<IssuedAccess> {
  const session = await requireSession();
  const athlete = await getAthlete(athleteId);
  if (!athlete) return { ok: false, error: "Atleta não encontrado." };
  if (athlete.status !== "ativo") return { ok: false, error: "Só atleta ativo pode ter acesso." };

  const { password, expiresAt } = await issueTempPassword(athlete.id, session.actorName);
  const firstName = athlete.full_name.trim().split(/\s+/)[0];
  const toGuardian = calculateAge(athlete.birth_date) < 18 && !!athlete.guardian_phone;
  const phone = toGuardian ? athlete.guardian_phone! : athlete.phone;
  const message = accessMessage({ firstName, password, toGuardian });

  await logAction({ actorName: session.actorName, action: "gerar_acesso_atleta", entity: "athletes", entityId: athlete.id });
  revalidatePath("/admin/acessos");
  return {
    ok: true,
    password,
    expiresAt,
    message,
    whatsappUrl: `https://wa.me/${phoneToWhatsappDigits(phone)}?text=${encodeURIComponent(message)}`,
    recipient: toGuardian ? `${athlete.guardian_name ?? "Responsável"} (responsável)` : athlete.full_name,
  };
}

export async function revokeAccessAction(athleteId: string) {
  const session = await requireSession();
  await revokeAccess(athleteId);
  await logAction({ actorName: session.actorName, action: "tirar_acesso_atleta", entity: "athletes", entityId: athleteId });
  revalidatePath("/admin/acessos");
}
