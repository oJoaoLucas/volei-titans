import "server-only";
import { GALLERY_IMAGE_MAX_BYTES } from "@/lib/site/gallery-image-limits";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Bucket público com as fotos do site (migration 0012). Nunca guardar foto de ficha de atleta aqui. */
export const GALLERY_BUCKET = "site-gallery";

const ALLOWED_TYPES = new Set(["image/webp", "image/jpeg", "image/png"]);


/** Sobe a foto (já comprimida no navegador) com um nome aleatório e devolve o caminho no bucket. */
export async function uploadGalleryImage(file: File): Promise<string> {
  if (!ALLOWED_TYPES.has(file.type)) throw new Error("Envie a foto em JPG, PNG ou WebP.");
  if (file.size > GALLERY_IMAGE_MAX_BYTES) throw new Error("A foto passou de 400 KB. Comprima o arquivo antes de enviar.");
  const ext = file.type === "image/png" ? "png" : file.type === "image/jpeg" ? "jpg" : "webp";
  const month = new Date().toISOString().slice(0, 7);
  const path = `${month}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabaseAdmin.storage
    .from(GALLERY_BUCKET)
    .upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: false, cacheControl: "31536000" });
  if (error) throw new Error(`Falha ao enviar a foto: ${error.message}`);
  return path;
}

export async function removeGalleryImage(path: string) {
  const { error } = await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([path]);
  if (error) console.error("[storage] falha ao apagar foto da galeria:", error.message);
}
