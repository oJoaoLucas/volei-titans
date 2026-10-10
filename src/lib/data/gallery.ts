import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { GALLERY_BUCKET } from "@/lib/storage/gallery";
import type { GalleryPhoto, GalleryTag } from "@/lib/types";

const ORDER = { taken_on: { ascending: false, nullsFirst: false }, created_at: { ascending: false } } as const;

/** URL pública da foto (o bucket site-gallery é público e só guarda fotos do site). */
export function galleryPhotoUrl(path: string): string {
  return supabaseAdmin.storage.from(GALLERY_BUCKET).getPublicUrl(path).data.publicUrl;
}

export type PublicGalleryPhoto = Pick<GalleryPhoto, "id" | "width" | "height" | "caption" | "tags" | "taken_on"> & {
  url: string;
};

function toPublic(p: GalleryPhoto): PublicGalleryPhoto {
  return {
    id: p.id,
    width: p.width,
    height: p.height,
    caption: p.caption,
    tags: p.tags,
    taken_on: p.taken_on,
    url: galleryPhotoUrl(p.storage_path),
  };
}

/** Fotos do site (só as publicadas). Com `featuredOnly`, só as marcadas como destaque. */
export async function listPublicGallery({
  tag,
  featuredOnly = false,
  limit,
}: { tag?: GalleryTag; featuredOnly?: boolean; limit?: number } = {}): Promise<PublicGalleryPhoto[]> {
  let query = supabaseAdmin
    .from("gallery_photos")
    .select("*")
    .eq("published", true)
    .order("taken_on", ORDER.taken_on)
    .order("created_at", ORDER.created_at);
  if (tag) query = query.contains("tags", [tag]);
  if (featuredOnly) query = query.eq("featured", true);
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  // a landing não pode cair se a galeria falhar: mostra a seção sem fotos
  if (error) {
    console.error("[gallery] falha ao listar:", error.message);
    return [];
  }
  return (data as GalleryPhoto[]).map(toPublic);
}

/** Todas as fotos, para o painel. */
export async function listGalleryForAdmin(): Promise<(GalleryPhoto & { url: string })[]> {
  const { data, error } = await supabaseAdmin
    .from("gallery_photos")
    .select("*")
    .order("taken_on", ORDER.taken_on)
    .order("created_at", ORDER.created_at);
  if (error) throw new Error(error.message);
  return (data as GalleryPhoto[]).map((p) => ({ ...p, url: galleryPhotoUrl(p.storage_path) }));
}

export async function getGalleryPhoto(id: string): Promise<GalleryPhoto | null> {
  const { data, error } = await supabaseAdmin.from("gallery_photos").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as GalleryPhoto | null;
}

export async function createGalleryPhoto(input: {
  storage_path: string;
  width: number;
  height: number;
  caption: string | null;
  tags: GalleryTag[];
  taken_on: string | null;
  created_by: string;
}): Promise<GalleryPhoto> {
  const { data, error } = await supabaseAdmin.from("gallery_photos").insert(input).select("*").single();
  if (error) throw new Error(error.message);
  return data as GalleryPhoto;
}

export async function updateGalleryPhoto(
  id: string,
  input: Partial<Pick<GalleryPhoto, "caption" | "tags" | "taken_on" | "published" | "featured">>
) {
  const { error } = await supabaseAdmin.from("gallery_photos").update(input).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteGalleryPhotoRow(id: string) {
  const { error } = await supabaseAdmin.from("gallery_photos").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
