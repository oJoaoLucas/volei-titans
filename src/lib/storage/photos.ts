import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { detectImageType, type ImageType } from "@/lib/storage/image-check";

const BUCKET = "athletes-photos";

/**
 * O navegador comprime a foto para ~200 KB; o original só chega se a compressão falhar.
 * 4 MB é o mesmo teto do corpo das server actions (next.config.ts) e do bucket (migration 0013).
 */
export const ATHLETE_PHOTO_MAX_BYTES = 4 * 1024 * 1024;

export type AthletePhoto = { bytes: ArrayBuffer; type: ImageType };

/**
 * Lê o campo "photo" do formulário e confere formato e tamanho ANTES de gravar o atleta:
 * assim uma foto inválida vira aviso na tela, e não um cadastro criado pela metade.
 * Sem foto escolhida devolve null.
 */
export async function readAthletePhoto(formData: FormData): Promise<AthletePhoto | { error: string } | null> {
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return null;
  const invalid = { error: "A foto precisa ser JPG, PNG ou WebP de até 4 MB. Escolha outra foto ou tire a foto da ficha." };
  if (file.size > ATHLETE_PHOTO_MAX_BYTES) return invalid;
  const bytes = await file.arrayBuffer();
  const type = detectImageType(new Uint8Array(bytes, 0, Math.min(16, bytes.byteLength)));
  return type ? { bytes, type } : invalid;
}

/** Sobe a foto já conferida por readAthletePhoto para o bucket privado. */
export async function uploadAthletePhoto(athleteId: string, photo: AthletePhoto): Promise<string> {
  const path = `${athleteId}/foto.webp`;
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, photo.bytes, {
    // o tipo vem da assinatura do arquivo, nunca do que o navegador declarou
    contentType: photo.type,
    upsert: true,
  });
  if (error) throw new Error(`Falha ao enviar a foto: ${error.message}`);
  return path;
}

export async function deleteAthletePhoto(path: string) {
  await supabaseAdmin.storage.from(BUCKET).remove([path]);
}

/** Gera uma URL assinada temporária para exibir a foto (bucket é privado). */
export async function getAthletePhotoUrl(
  path: string | null,
  expiresInSeconds = 60 * 60
): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await supabaseAdmin.storage
    .from(BUCKET)
    .createSignedUrl(path, expiresInSeconds);
  if (error) {
    console.error("[storage] falha ao gerar signed URL:", error.message);
    return null;
  }
  return data.signedUrl;
}

/** Várias fotos de uma vez (uma chamada ao storage em vez de uma por atleta). Mantém a ordem; sem foto vira null. */
export async function getAthletePhotoUrls(
  paths: (string | null)[],
  expiresInSeconds = 60 * 60
): Promise<(string | null)[]> {
  const wanted = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  if (wanted.length === 0) return paths.map(() => null);

  const { data, error } = await supabaseAdmin.storage.from(BUCKET).createSignedUrls(wanted, expiresInSeconds);
  if (error || !data) {
    console.error("[storage] falha ao gerar signed URLs:", error?.message);
    return paths.map(() => null);
  }
  const byPath = new Map(data.map((d) => [d.path, d.signedUrl]));
  return paths.map((p) => (p ? (byPath.get(p) ?? null) : null));
}
