import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { detectImageType } from "@/lib/storage/image-check";

const BUCKET = "athlete-documents";

/** Mesmo teto do corpo das server actions (next.config.ts). Foto de atestado é comprimida no celular antes. */
export const DOCUMENT_MAX_BYTES = 4 * 1024 * 1024;

type DocType = "application/pdf" | "image/jpeg" | "image/png" | "image/webp";
export type AthleteDocument = { bytes: ArrayBuffer; type: DocType };

const EXT: Record<DocType, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/**
 * Lê o arquivo do atestado e confere o formato pela assinatura do arquivo (não pelo nome nem pelo tipo
 * que o navegador declara). Sem arquivo devolve null.
 */
export async function readDocument(formData: FormData, field: string): Promise<AthleteDocument | { error: string } | null> {
  const file = formData.get(field);
  if (!(file instanceof File) || file.size === 0) return null;
  const invalid = { error: "O atestado precisa ser PDF ou foto (JPG, PNG) de até 4 MB." };
  if (file.size > DOCUMENT_MAX_BYTES) return invalid;
  const bytes = await file.arrayBuffer();
  const head = new Uint8Array(bytes, 0, Math.min(16, bytes.byteLength));
  // %PDF
  if (head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46) return { bytes, type: "application/pdf" };
  const image = detectImageType(head);
  return image ? { bytes, type: image } : invalid;
}

export async function uploadDocument(athleteId: string, doc: AthleteDocument): Promise<string> {
  const path = `${athleteId}/atestado-${crypto.randomUUID()}.${EXT[doc.type]}`;
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, doc.bytes, { contentType: doc.type, upsert: false });
  if (error) throw new Error(`Falha ao enviar o atestado: ${error.message}`);
  return path;
}

export async function removeDocuments(paths: string[]) {
  if (paths.length) await supabaseAdmin.storage.from(BUCKET).remove(paths);
}

/** Link temporário (5 min) para a comissão abrir o atestado; o bucket é privado. */
export async function getDocumentUrl(path: string, expiresInSeconds = 300): Promise<string | null> {
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).createSignedUrl(path, expiresInSeconds);
  if (error) {
    console.error("[storage] falha ao gerar link do atestado:", error.message);
    return null;
  }
  return data.signedUrl;
}

/* ---------- Assinatura desenhada no dedo ---------- */

/** PNG de assinatura: no máximo 300 KB (o canvas exporta algo em torno de 20 a 60 KB). */
export const SIGNATURE_MAX_BYTES = 300 * 1024;
const SIGNATURE_ERROR = "Não consegui ler a assinatura. Assine de novo no quadro e envie.";

/**
 * Lê a assinatura (data URL PNG vinda do campo hidden), confere pela assinatura do arquivo e pelas
 * dimensões do PNG. Sem assinatura devolve null.
 */
export function readSignature(formData: FormData, field: string): { bytes: Uint8Array } | { error: string } | null {
  const raw = String(formData.get(field) ?? "");
  if (!raw) return null;
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(raw);
  if (!m) return { error: SIGNATURE_ERROR };
  const bytes = new Uint8Array(Buffer.from(m[1], "base64"));
  if (bytes.byteLength > SIGNATURE_MAX_BYTES) return { error: "A assinatura ficou pesada demais. Limpe e assine de novo, com traços mais simples." };
  if (bytes.byteLength < 100 || detectImageType(bytes) !== "image/png") return { error: SIGNATURE_ERROR };
  // IHDR: largura e altura nos bytes 16..23
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const w = view.getUint32(16);
  const h = view.getUint32(20);
  if (w < 100 || w > 2000 || h < 50 || h > 1200) return { error: SIGNATURE_ERROR };
  return { bytes };
}

export async function uploadSignature(athleteId: string, bytes: Uint8Array): Promise<string> {
  const path = `${athleteId}/assinatura_${crypto.randomUUID()}.png`;
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, bytes, { contentType: "image/png", upsert: false });
  if (error) throw new Error(`Falha ao enviar a assinatura: ${error.message}`);
  return path;
}

/** Baixa a assinatura no servidor (para o PDF). Se falhar, devolve null e a ficha sai sem a imagem. */
export async function downloadSignature(path: string): Promise<Buffer | null> {
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).download(path);
  if (error || !data) {
    console.error("[storage] falha ao baixar a assinatura:", error?.message);
    return null;
  }
  return Buffer.from(await data.arrayBuffer());
}
