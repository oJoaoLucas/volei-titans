import "server-only";
import { GALLERY_IMAGE_MAX_BYTES } from "@/lib/site/gallery-image-limits";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { detectImageType } from "@/lib/storage/image-check";
import { todayInSaoPaulo } from "@/lib/utils/format";

/** Bucket público com as fotos do site (migration 0012). Nunca guardar foto de ficha de atleta aqui. */
export const GALLERY_BUCKET = "site-gallery";

/** Sobe a foto (já comprimida no navegador) com um nome aleatório e devolve o caminho no bucket. */
export async function uploadGalleryImage(file: File): Promise<string> {
  if (file.size > GALLERY_IMAGE_MAX_BYTES) throw new Error("A foto passou de 400 KB. Comprima o arquivo antes de enviar.");
  const bytes = await file.arrayBuffer();
  // o formato vem da assinatura do arquivo, não do tipo que o navegador declarou
  const type = detectImageType(new Uint8Array(bytes, 0, Math.min(16, bytes.byteLength)));
  if (!type) throw new Error("Envie a foto em JPG, PNG ou WebP.");
  const ext = type === "image/png" ? "png" : type === "image/jpeg" ? "jpg" : "webp";
  // pasta do mês no fuso de São Paulo (UTC virava o mês seguinte no fim do último dia)
  const month = todayInSaoPaulo().slice(0, 7);
  const path = `${month}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabaseAdmin.storage
    .from(GALLERY_BUCKET)
    .upload(path, bytes, { contentType: type, upsert: false, cacheControl: "31536000" });
  if (error) throw new Error(`Falha ao enviar a foto: ${error.message}`);
  return path;
}

export async function removeGalleryImage(path: string) {
  const { error } = await supabaseAdmin.storage.from(GALLERY_BUCKET).remove([path]);
  if (error) console.error("[storage] falha ao apagar foto da galeria:", error.message);
}
