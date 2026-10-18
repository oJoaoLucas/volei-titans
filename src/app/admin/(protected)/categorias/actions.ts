"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { createCategory, updateCategory } from "@/lib/data/categories";
import { logAction } from "@/lib/data/audit";
import { categorySchema } from "@/lib/validation/misc";

export type CategoryFormState = { error: string | null; ok: boolean };

function parseDays(formData: FormData): number[] {
  return formData
    .getAll("training_days")
    .map((v) => Number(v))
    .filter((n) => !Number.isNaN(n));
}

export async function createCategoryAction(
  _prev: CategoryFormState,
  formData: FormData
): Promise<CategoryFormState> {
  const session = await requireSession();

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    training_days: parseDays(formData),
    training_time: formData.get("training_time"),
    active: true,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos.", ok: false };
  }

  const category = await createCategory(parsed.data);
  await logAction({
    actorName: session.actorName,
    action: "criar_categoria",
    entity: "categories",
    entityId: category.id,
  });
  revalidatePath("/admin/categorias");
  // o quadro "Qual turma é a sua?" da página inicial lê as turmas
  revalidatePath("/");
  return { error: null, ok: true };
}

export async function updateCategoryAction(
  id: string,
  _prev: CategoryFormState,
  formData: FormData
): Promise<CategoryFormState> {
  const session = await requireSession();

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    training_days: parseDays(formData),
    training_time: formData.get("training_time"),
    active: formData.get("active") === "on",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos.", ok: false };
  }

  await updateCategory(id, parsed.data);
  await logAction({
    actorName: session.actorName,
    action: "editar_categoria",
    entity: "categories",
    entityId: id,
  });
  revalidatePath("/admin/categorias");
  // o quadro "Qual turma é a sua?" da página inicial lê as turmas
  revalidatePath("/");
  return { error: null, ok: true };
}

export async function toggleCategoryActiveAction(id: string, active: boolean) {
  const session = await requireSession();
  await updateCategory(id, { active });
  await logAction({
    actorName: session.actorName,
    action: active ? "ativar_categoria" : "desativar_categoria",
    entity: "categories",
    entityId: id,
  });
  revalidatePath("/admin/categorias");
  // o quadro "Qual turma é a sua?" da página inicial lê as turmas
  revalidatePath("/");
}
