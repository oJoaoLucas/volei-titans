"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { seesMoney } from "@/lib/auth/roles";
import { athleteFormSchema, parseAthleteFormData } from "@/lib/validation/athlete";
import { updateAthlete, findAthleteByCpf, updateAthletePhoto } from "@/lib/data/athletes";
import { readAthletePhoto, uploadAthletePhoto } from "@/lib/storage/photos";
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

  const photo = await readAthletePhoto(formData);
  if (photo && "error" in photo) return { error: photo.error, ok: false };

  const existing = await findAthleteByCpf(parsed.data.cpf);
  if (existing && existing.id !== id) {
    return { error: "Já existe outro atleta cadastrado com esse CPF.", ok: false };
  }

  // a comissão não vê nem mexe na mensalidade: os campos dela ficam como estão no banco
  const values = { ...parsed.data } as Partial<typeof parsed.data>;
  if (!seesMoney(session.role)) {
    delete values.fee_amount;
    delete values.fee_due_day;
  }
  await updateAthlete(id, values);

  if (photo) {
    const path = await uploadAthletePhoto(id, photo);
    await updateAthletePhoto(id, path);
  }

  await logAction({ actorName: session.actorName, action: "editar_atleta", entity: "athletes", entityId: id });
  revalidatePath(`/admin/atletas/${id}`);
  revalidatePath("/admin/atletas");
  redirect(`/admin/atletas/${id}`);
}
