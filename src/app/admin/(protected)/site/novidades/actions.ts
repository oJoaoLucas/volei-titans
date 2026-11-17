"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { GALLERY_IMAGE_MAX_SIDE } from "@/lib/site/gallery-image-limits";
import { requireSession } from "@/lib/auth/session";
import { logAction } from "@/lib/data/audit";
import { getGalleryPhoto } from "@/lib/data/gallery";
import { createNews, deleteNewsRow, galleryFileInUse, getNews, slugTaken, updateNews } from "@/lib/data/news";
import { newsSlug } from "@/lib/site/news-slug";
import { removeGalleryImage, uploadGalleryImage } from "@/lib/storage/gallery";
import { newsSchema } from "@/lib/validation/news";

type Result = { ok: boolean; error?: string };
type Cover = { cover_path: string | null; cover_width: number | null; cover_height: number | null };

/** A landing, a lista e a página da notícia leem essa tabela: toda mudança atualiza o site na hora. */
function refresh(slug?: string) {
  revalidatePath("/admin/site/novidades");
  revalidatePath("/");
  revalidatePath("/novidades");
  if (slug) revalidatePath(`/novidades/${slug}`);
  revalidatePath("/sitemap.xml");
}

function message(e: unknown) {
  return e instanceof Error ? e.message : "Não deu pra salvar agora. Tente de novo.";
}

function readFields(formData: FormData) {
  return newsSchema.safeParse({
    title: formData.get("title") ?? "",
    summary: formData.get("summary") ?? "",
    body: formData.get("body") ?? "",
    news_date: formData.get("news_date") ?? "",
    instagram_url: formData.get("instagram_url") ?? "",
    published: formData.get("published") === "on",
  });
}

const sizeSchema = z.object({
  width: z.coerce.number().int().positive().max(GALLERY_IMAGE_MAX_SIDE),
  height: z.coerce.number().int().positive().max(GALLERY_IMAGE_MAX_SIDE),
});

/**
 * Capa escolhida no formulário: foto nova (já comprimida no navegador), uma foto da galeria
 * (usa o mesmo arquivo, sem copiar) ou nenhuma. `undefined` = não mexer na capa atual.
 */
async function readCover(formData: FormData): Promise<Cover | undefined> {
  const mode = formData.get("cover_mode");
  if (mode === "none") return { cover_path: null, cover_width: null, cover_height: null };
  if (mode === "gallery") {
    const photo = await getGalleryPhoto(String(formData.get("gallery_photo_id") ?? ""));
    if (!photo) throw new Error("Essa foto não está mais na galeria. Escolha outra.");
    return { cover_path: photo.storage_path, cover_width: photo.width, cover_height: photo.height };
  }
  if (mode === "upload") {
    const file = formData.get("cover");
    if (!(file instanceof File) || file.size === 0) throw new Error("Escolha a foto da capa.");
    const size = sizeSchema.safeParse({ width: formData.get("cover_width"), height: formData.get("cover_height") });
    if (!size.success) throw new Error("Não deu pra ler o tamanho da foto. Escolha de novo.");
    const path = await uploadGalleryImage(file);
    return { cover_path: path, cover_width: size.data.width, cover_height: size.data.height };
  }
  return undefined;
}

/** Só apaga o arquivo se nenhuma foto da galeria e nenhuma outra notícia usam ele. */
async function dropCoverFile(path: string | null) {
  if (path && !(await galleryFileInUse(path))) await removeGalleryImage(path);
}

async function freeSlug(title: string): Promise<string> {
  const base = newsSlug(title);
  if (!(await slugTaken(base))) return base;
  for (let n = 2; n < 50; n++) {
    const candidate = `${base}-${n}`;
    if (!(await slugTaken(candidate))) return candidate;
  }
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function createNewsAction(formData: FormData): Promise<Result> {
  const session = await requireSession();
  const parsed = readFields(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };

  let slug: string;
  try {
    const cover = (await readCover(formData)) ?? { cover_path: null, cover_width: null, cover_height: null };
    slug = await freeSlug(parsed.data.title);
    const news = await createNews({ ...parsed.data, ...cover, slug, created_by: session.actorName });
    await logAction({ actorName: session.actorName, action: "criar_noticia", entity: "site_news", entityId: news.id });
  } catch (e) {
    return { ok: false, error: message(e) };
  }
  refresh(slug);
  return { ok: true };
}

/** O endereço (slug) não muda na edição: o link que já foi compartilhado continua valendo. */
export async function updateNewsAction(id: string, formData: FormData): Promise<Result> {
  const session = await requireSession();
  const parsed = readFields(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };

  const current = await getNews(id);
  if (!current) return { ok: false, error: "Essa notícia não existe mais." };
  try {
    const cover = await readCover(formData);
    await updateNews(id, { ...parsed.data, ...(cover ?? {}) });
    // a capa antiga só sai do bucket depois que a notícia já aponta para a nova
    if (cover && cover.cover_path !== current.cover_path) await dropCoverFile(current.cover_path);
    await logAction({ actorName: session.actorName, action: "editar_noticia", entity: "site_news", entityId: id });
  } catch (e) {
    return { ok: false, error: message(e) };
  }
  refresh(current.slug);
  return { ok: true };
}

export async function setNewsPublishedAction(id: string, published: boolean): Promise<Result> {
  const session = await requireSession();
  const current = await getNews(id);
  if (!current) return { ok: false, error: "Essa notícia não existe mais." };
  await updateNews(id, { published });
  await logAction({
    actorName: session.actorName,
    action: published ? "publicar_noticia" : "esconder_noticia",
    entity: "site_news",
    entityId: id,
  });
  refresh(current.slug);
  return { ok: true };
}

export async function deleteNewsAction(id: string) {
  const session = await requireSession();
  const current = await getNews(id);
  if (!current) return;
  await deleteNewsRow(id);
  await dropCoverFile(current.cover_path);
  await logAction({ actorName: session.actorName, action: "excluir_noticia", entity: "site_news", entityId: id });
  refresh(current.slug);
}
