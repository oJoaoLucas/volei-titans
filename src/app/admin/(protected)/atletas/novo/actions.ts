"use server";

import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { seesMoney } from "@/lib/auth/roles";
import { athleteFormSchema, parseAthleteFormData } from "@/lib/validation/athlete";
import { createAthlete, findAthleteByCpf, updateAthletePhoto } from "@/lib/data/athletes";
import { readAthletePhoto, uploadAthletePhoto } from "@/lib/storage/photos";
import { logAction } from "@/lib/data/audit";
import type { AthleteActionState } from "@/components/inscricao/AthleteForm";

export async function adminCreateAthleteAction(
  _prev: AthleteActionState,
  formData: FormData
): Promise<AthleteActionState> {
  const session = await requireSession();

  const raw = parseAthleteFormData(formData);
  const parsed = athleteFormSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Confira os dados do formulário.", ok: false };
  }

  const photo = await readAthletePhoto(formData);
  if (photo && "error" in photo) return { error: photo.error, ok: false };

  const existing = await findAthleteByCpf(parsed.data.cpf);
  if (existing) {
    return {
      error: `Já existe um cadastro com esse CPF: ${existing.full_name} (${existing.status}). Procure na aba correspondente de Atletas.`,
      ok: false,
    };
  }

  // a comissão não define mensalidade: atleta novo dela usa o padrão das configurações
  const data = seesMoney(session.role) ? parsed.data : { ...parsed.data, fee_amount: null, fee_due_day: null };
  const athlete = await createAthlete(data, {
    source: "admin",
    status: "ativo",
    withConsents: false,
  });

  if (photo) {
    const path = await uploadAthletePhoto(athlete.id, photo);
    await updateAthletePhoto(athlete.id, path);
  }

  await logAction({
    actorName: session.actorName,
    action: "cadastrar_atleta",
    entity: "athletes",
    entityId: athlete.id,
  });

  redirect(`/admin/atletas/${athlete.id}`);
}
