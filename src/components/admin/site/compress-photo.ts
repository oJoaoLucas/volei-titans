import imageCompression from "browser-image-compression";
import { GALLERY_IMAGE_MAX_BYTES, GALLERY_IMAGE_MAX_SIDE } from "@/lib/site/gallery-image-limits";

export type CompressedPhoto = { file: File; width: number; height: number };

/** Comprime a foto no navegador (WebP, até 400 KB e 1600 px). Nunca devolve o original se a compressão falhar. */
export async function compressPhoto(file: File): Promise<CompressedPhoto> {
  const compressed = await imageCompression(file, {
    maxWidthOrHeight: GALLERY_IMAGE_MAX_SIDE,
    maxSizeMB: GALLERY_IMAGE_MAX_BYTES / (1024 * 1024),
    fileType: "image/webp",
    initialQuality: 0.78,
    useWebWorker: true,
  });
  // Alguns navegadores exportam JPEG quando WebP não está disponível.
  if (!["image/webp", "image/jpeg", "image/png"].includes(compressed.type) || compressed.size > GALLERY_IMAGE_MAX_BYTES) {
    throw new Error("Não foi possível comprimir a foto até 400 KB. Tente exportá-la em JPG ou WebP.");
  }
  const ext = compressed.type === "image/webp" ? "webp" : compressed.type === "image/jpeg" ? "jpg" : "png";
  const out = new File([compressed], `foto.${ext}`, { type: compressed.type });
  const bitmap = await createImageBitmap(out);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  if (Math.max(size.width, size.height) > GALLERY_IMAGE_MAX_SIDE) throw new Error("A foto não foi redimensionada. Escolha outro arquivo.");
  return { file: out, ...size };
}
