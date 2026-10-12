"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { GALLERY_IMAGE_MAX_SIDE } from "@/lib/site/gallery-image-limits";
import { requireSession } from "@/lib/auth/session";
import { logAction } from "@/lib/data/audit";
import {
  createGalleryPhoto,
  deleteGalleryPhotoRow,
  getGalleryPhoto,
  updateGalleryPhoto,
} from "@/lib/data/gallery";
import {
  addInstagramPost,
  deleteInstagramPost,
  listInstagramPosts,
  MAX_INSTAGRAM_POSTS,
  reorderInstagramPosts,
} from "@/lib/data/instagram";
import { removeGalleryImage, uploadGalleryImage } from "@/lib/storage/gallery";
import { GALLERY_TAGS } from "@/lib/types";
import { galleryPhotoUpdateSchema, galleryTagsSchema, parseInstagramUrl, type GalleryPhotoUpdateInput } from "@/lib/validation/site";

type Result = { ok: boolean; error?: string };

/** O site público lê essas tabelas: toda mudança atualiza a landing e a galeria na hora. */
function refresh() {
  revalidatePath("/admin/site");
  revalidatePath("/");
  revalidatePath("/galeria");
  // cada coleção pelo caminho real: o padrão "/galeria/[tag]" não invalidava as páginas geradas
  // por generateStaticParams (a coleção só mudava no revalidate de 5 minutos)
  for (const tag of GALLERY_TAGS) revalidatePath(`/galeria/${tag}`);
  revalidatePath("/sitemap.xml");
}

function message(e: unknown) {
  return e instanceof Error ? e.message : "Não deu pra salvar agora. Tente de novo.";
}

const uploadSchema = z.object({
  // mesma regra da edição: até 140 caracteres, vazio vira "sem legenda"
  caption: galleryPhotoUpdateSchema.shape.caption,
  width: z.coerce.number().int().positive().max(GALLERY_IMAGE_MAX_SIDE),
  height: z.coerce.number().int().positive().max(GALLERY_IMAGE_MAX_SIDE),
  taken_on: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .or(z.literal(""))
    .transform((v) => (v ? v : null)),
});

/** Uma foto por chamada (o painel manda em sequência e mostra o progresso). */
export async function uploadGalleryPhotoAction(formData: FormData): Promise<Result> {
  const session = await requireSession();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Escolha uma foto." };

  const parsed = uploadSchema.safeParse({
    caption: formData.get("caption") ?? "",
    width: formData.get("width"),
    height: formData.get("height"),
    taken_on: formData.get("taken_on") ?? "",
  });
  const tags = galleryTagsSchema.safeParse(formData.getAll("tags"));
  if (!parsed.success || !tags.success) {
    const captionIssue = parsed.success ? null : parsed.error.issues.find((i) => i.path[0] === "caption");
    return { ok: false, error: captionIssue?.message ?? "Confira a data e as etiquetas." };
  }

  try {
    const path = await uploadGalleryImage(file);
    const photo = await createGalleryPhoto({
      storage_path: path,
      width: parsed.data.width,
      height: parsed.data.height,
      taken_on: parsed.data.taken_on,
      tags: tags.data,
      caption: parsed.data.caption,
      created_by: session.actorName,
    });
    await logAction({ actorName: session.actorName, action: "enviar_foto_galeria", entity: "gallery_photos", entityId: photo.id });
  } catch (e) {
    return { ok: false, error: message(e) };
  }
  refresh();
  return { ok: true };
}

export async function updateGalleryPhotoAction(id: string, input: GalleryPhotoUpdateInput): Promise<Result> {
  const session = await requireSession();
  const parsed = galleryPhotoUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  await updateGalleryPhoto(id, parsed.data);
  await logAction({ actorName: session.actorName, action: "editar_foto_galeria", entity: "gallery_photos", entityId: id });
  refresh();
  return { ok: true };
}

/** Liga/desliga "aparece no site" e "destaque na página inicial". */
export async function setGalleryFlagAction(id: string, flag: "published" | "featured", value: boolean): Promise<Result> {
  const session = await requireSession();
  if (flag !== "published" && flag !== "featured") return { ok: false, error: "Opção inválida." };
  await updateGalleryPhoto(id, { [flag]: value });
  await logAction({
    actorName: session.actorName,
    action: flag === "published" ? (value ? "mostrar_foto_site" : "esconder_foto_site") : value ? "destacar_foto" : "tirar_destaque_foto",
    entity: "gallery_photos",
    entityId: id,
  });
  refresh();
  return { ok: true };
}

export async function deleteGalleryPhotoAction(id: string) {
  const session = await requireSession();
  const photo = await getGalleryPhoto(id);
  if (!photo) return;
  await deleteGalleryPhotoRow(id);
  await removeGalleryImage(photo.storage_path);
  await logAction({ actorName: session.actorName, action: "excluir_foto_galeria", entity: "gallery_photos", entityId: id });
  refresh();
}

export async function addInstagramPostAction(url: string): Promise<Result> {
  const session = await requireSession();
  const parsed = parseInstagramUrl(String(url ?? ""));
  if (!parsed) return { ok: false, error: "Cole o link de um post ou reel do Instagram (instagram.com/p/... ou /reel/...)." };
  const current = await listInstagramPosts();
  if (current.length >= MAX_INSTAGRAM_POSTS) {
    return { ok: false, error: `O painel guarda até ${MAX_INSTAGRAM_POSTS} links. Remova um antes de adicionar outro.` };
  }
  try {
    await addInstagramPost({ ...parsed, created_by: session.actorName });
  } catch (e) {
    return { ok: false, error: message(e) };
  }
  await logAction({ actorName: session.actorName, action: "adicionar_post_instagram", entity: "instagram_posts", entityId: null });
  refresh();
  return { ok: true };
}

export async function removeInstagramPostAction(id: string) {
  const session = await requireSession();
  await deleteInstagramPost(id);
  await logAction({ actorName: session.actorName, action: "remover_post_instagram", entity: "instagram_posts", entityId: id });
  refresh();
}

export async function moveInstagramPostAction(id: string, direction: "up" | "down"): Promise<Result> {
  await requireSession();
  const posts = await listInstagramPosts();
  const ids = posts.map((p) => p.id);
  const from = ids.indexOf(id);
  const to = direction === "up" ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= ids.length) return { ok: true };
  [ids[from], ids[to]] = [ids[to], ids[from]];
  await reorderInstagramPosts(ids);
  refresh();
  return { ok: true };
}
