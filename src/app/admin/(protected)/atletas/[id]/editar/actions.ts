"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { athleteFormSchema, parseAthleteFormData } from "@/lib/validation/athlete";
import { getAthlete, updateAthlete, findAthleteByCpf, updateAthletePhoto } from "@/lib/data/athletes";
import { uploadAthletePhoto } from "@/lib/storage/photos";
import { logAction } from "@/lib/data/audit";
import type { AthleteActionState } from "@/components/inscricao/AthleteForm";

export async function updateAthleteAction(
  id: string,
  _prev: AthleteActionState,
  formData: FormData
): Promise<AthleteActionState> {
  const session = await requireSession();

  const raw = parseAthleteFormData(formData);
  const parsed = athleteFormSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Confira os dados do formulário.", ok: false };
  }

  const existing = await findAthleteByCpf(parsed.data.cpf);
  if (existing && existing.id !== id) {
    return { error: "Já existe outro atleta cadastrado com esse CPF.", ok: false };
  }

  await updateAthlete(id, parsed.data);

  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const path = await uploadAthletePhoto(id, photo);
    await updateAthletePhoto(id, path);
  }

  await logAction({ actorName: session.actorName, action: "editar_atleta", entity: "athletes", entityId: id });
  revalidatePath(`/admin/atletas/${id}`);
  revalidatePath("/admin/atletas");
  redirect(`/admin/atletas/${id}`);
}

export async function getAthleteForEdit(id: string) {
  return getAthlete(id);
}
