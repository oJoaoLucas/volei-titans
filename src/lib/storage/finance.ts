import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { detectImageType } from "@/lib/storage/image-check";

/** Comprovantes (gastos, patrocínios, mensalidades) e logos dos patrocinadores. Privado: só link temporário. */
const BUCKET = "finance-docs";
/** Mesmo teto do corpo das server actions; a foto é reduzida no celular antes de subir. */
export const FINANCE_FILE_MAX_BYTES = 4 * 1024 * 1024;

type FileType = "application/pdf" | "image/jpeg" | "image/png" | "image/webp";
export type FinanceFile = { bytes: ArrayBuffer; type: FileType };
export type FinanceFolder = "gastos" | "entradas" | "patrocinios" | "mensalidades" | "logos";

const EXT: Record<FileType, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/**
 * Lê o arquivo do formulário e confere o formato pela assinatura do arquivo (não pelo nome).
 * Logo aceita só imagem; comprovante aceita imagem ou PDF. Sem arquivo devolve null.
 */
export async function readFinanceFile(formData: FormData, field: string, opts: { imageOnly?: boolean } = {}): Promise<FinanceFile | { error: string } | null> {
  const file = formData.get(field);
  if (!(file instanceof File) || file.size === 0) return null;
  const invalid = { error: opts.imageOnly ? "O logo precisa ser imagem (JPG, PNG ou WebP) de até 4 MB." : "O comprovante precisa ser foto (JPG, PNG) ou PDF de até 4 MB." };
  if (file.size > FINANCE_FILE_MAX_BYTES) return invalid;
  const bytes = await file.arrayBuffer();
  const head = new Uint8Array(bytes, 0, Math.min(16, bytes.byteLength));
  if (!opts.imageOnly && head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46) return { bytes, type: "application/pdf" };
  const image = detectImageType(head);
  return image ? { bytes, type: image } : invalid;
}

export async function uploadFinanceFile(folder: FinanceFolder, file: FinanceFile): Promise<string> {
  const path = `${folder}/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${EXT[file.type]}`;
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, file.bytes, { contentType: file.type, upsert: false });
  if (error) throw new Error(`Falha ao enviar o arquivo: ${error.message}`);
  return path;
}

export async function removeFinanceFiles(paths: (string | null | undefined)[]) {
  const list = paths.filter((p): p is string => !!p);
  if (list.length) await supabaseAdmin.storage.from(BUCKET).remove(list);
}

/** Links temporários para vários arquivos de uma vez (logos na lista, por exemplo). */
export async function financeFileUrls(paths: (string | null | undefined)[], expiresIn = 3600): Promise<Map<string, string>> {
  const list = [...new Set(paths.filter((p): p is string => !!p))];
  const out = new Map<string, string>();
  if (!list.length) return out;
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).createSignedUrls(list, expiresIn);
  if (error) {
    console.error("[storage] falha ao gerar links do financeiro:", error.message);
    return out;
  }
  for (const d of data ?? []) if (d.signedUrl && d.path) out.set(d.path, d.signedUrl);
  return out;
}

/** Baixa o arquivo no servidor (para juntar os comprovantes num .zip). */
export async function downloadFinanceFile(path: string): Promise<ArrayBuffer | null> {
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).download(path);
  if (error || !data) return null;
  return data.arrayBuffer();
}

/** Só caminhos que este módulo cria (evita usar a rota de arquivo para abrir outra coisa do bucket). */
export function isFinancePath(path: string): boolean {
  return /^(gastos|patrocinios|mensalidades|logos)\/\d{4}-\d{2}\/[0-9a-f-]{36}\.(pdf|jpg|png|webp)$/.test(path);
}

/** Link do painel para abrir o arquivo (passa pela checagem de login). */
export const financeFileHref = (path: string | null | undefined) => (path ? `/admin/financeiro/arquivo?p=${encodeURIComponent(path)}` : null);
