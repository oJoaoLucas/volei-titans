import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

const BUCKET = "athletes-photos";

/** Sobe a foto (já comprimida no navegador) para o bucket privado. */
export async function uploadAthletePhoto(athleteId: string, file: File): Promise<string> {
  const path = `${athleteId}/foto.webp`;
  const arrayBuffer = await file.arrayBuffer();
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, arrayBuffer, {
    contentType: file.type || "image/webp",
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
