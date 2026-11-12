import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { detectImageType, type ImageType } from "@/lib/storage/image-check";

const BUCKET = "assessment-photos";
/** A foto chega comprimida do celular (~300 KB); 3 MB é o teto do bucket (migration 0022). */
export const PHOTO_MAX_BYTES = 3 * 1024 * 1024;

export const PHOTO_KINDS = [
  { key: "frente", label: "Frente", how: "De frente, braços soltos, olhando para a frente." },
  { key: "perfil", label: "Perfil direito", how: "De lado, o lado direito virado para a câmera." },
  { key: "costas", label: "Costas", how: "De costas, braços soltos." },
  { key: "regua", label: "Toque na régua (opcional)", how: "Foto da marca do salto na régua da parede." },
] as const;
export type PhotoKind = (typeof PHOTO_KINDS)[number]["key"];

const EXT: Record<ImageType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function readPhoto(formData: FormData): Promise<{ bytes: ArrayBuffer; type: ImageType } | { error: string }> {
  const file = formData.get("foto");
  if (!(file instanceof File) || file.size === 0) return { error: "Tire ou escolha a foto." };
  if (file.size > PHOTO_MAX_BYTES) return { error: "Foto grande demais (máximo 3 MB)." };
  const bytes = await file.arrayBuffer();
  const type = detectImageType(new Uint8Array(bytes, 0, Math.min(16, bytes.byteLength)));
  return type ? { bytes, type } : { error: "O arquivo precisa ser uma foto (JPG, PNG ou WebP)." };
}

/** Nome_AAAA-MM-DD_Tipo (Guia de Fotos do Prof. Fagner), sem acento nem espaço. */
export function photoFileName(fullName: string, date: string, kind: PhotoKind, type: ImageType) {
  const first = fullName.trim().split(/\s+/)[0].normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]/g, "") || "Atleta";
  const tipo = { frente: "PosturaFrente", perfil: "PosturaPerfil", costas: "PosturaCostas", regua: "Regua" }[kind];
  return `${first}_${date}_${tipo}.${EXT[type]}`;
}

export async function uploadPhoto(path: string, bytes: ArrayBuffer, type: ImageType) {
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, bytes, { contentType: type, upsert: true });
  if (error) throw new Error(`Falha ao enviar a foto: ${error.message}`);
}

export async function removePhotos(paths: string[]) {
  if (paths.length) await supabaseAdmin.storage.from(BUCKET).remove(paths);
}

/** Links temporários (1 h) para várias fotos de uma vez. Mantém a ordem; falha vira null. */
export async function photoUrls(paths: string[], expiresIn = 3600): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!paths.length) return out;
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).createSignedUrls(paths, expiresIn);
  if (error) {
    console.error("[storage] falha ao gerar links das fotos:", error.message);
    return out;
  }
  for (const d of data ?? []) if (d.signedUrl && d.path) out.set(d.path, d.signedUrl);
  return out;
}
