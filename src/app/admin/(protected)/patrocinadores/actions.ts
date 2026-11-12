"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/lib/auth/session";
import { MONEY } from "@/lib/auth/roles";
import { logAction } from "@/lib/data/audit";
import {
  createSponsor,
  createSponsorPayment,
  deleteSponsor,
  deleteSponsorPayment,
  setSponsorActive,
  updateSponsor,
  updateSponsorPayment,
} from "@/lib/data/finance";
import { readFinanceFile, removeFinanceFiles, uploadFinanceFile } from "@/lib/storage/finance";

type Result = { ok: boolean; error?: string; id?: string; duplicate?: boolean };

const METHODS = ["pix", "dinheiro", "cartao", "transferencia", "boleto", "outro"] as const;

/** Aceita "1500", "1500,50" e "1.500,50". */
function parseAmount(raw: string): number {
  const clean = raw.replace(/[^\d.,]/g, "");
  const normalized = clean.includes(",") ? clean.replace(/\./g, "").replace(",", ".") : clean;
  return Number(normalized);
}

const emptyToNull = (v: string) => (v.trim() ? v.trim() : null);

const sponsorSchema = z.object({
  name: z.string().trim().min(2, "Escreva o nome do patrocinador.").max(120, "Nome muito longo."),
  contact_name: z.string().max(120, "Nome do contato muito longo.").transform(emptyToNull),
  contact_phone: z.string().max(30, "Telefone muito longo.").transform(emptyToNull),
  notes: z.string().max(1000, "Observações muito longas.").transform(emptyToNull),
  active: z.boolean(),
});

const paymentSchema = z.object({
  paid_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha a data do pagamento."),
  amount: z
    .string()
    .transform(parseAmount)
    .pipe(z.number({ error: "Informe o valor." }).positive("Informe um valor maior que zero.").max(9999999, "Valor alto demais.")),
  payment_method: z.enum(METHODS, { error: "Escolha a forma de pagamento." }),
  notes: z.string().max(500, "Observação muito longa.").transform(emptyToNull),
  client_request_id: z.string().uuid().nullable(),
});

const str = (fd: FormData, k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");

function revalidateSponsor(id?: string) {
  revalidatePath("/admin/patrocinadores");
  if (id) revalidatePath(`/admin/patrocinadores/${id}`);
  revalidatePath("/admin/prestacao-contas");
}

/** Cria (id null) ou edita o patrocinador. O arquivo sobe antes de gravar; se gravar falhar, o arquivo sai. */
export async function saveSponsorAction(id: string | null, formData: FormData): Promise<Result> {
  const session = await requireSession(MONEY);
  const parsed = sponsorSchema.safeParse({
    name: str(formData, "name"),
    contact_name: str(formData, "contact_name"),
    contact_phone: str(formData, "contact_phone"),
    notes: str(formData, "notes"),
    active: str(formData, "active") !== "0",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };

  const file = await readFinanceFile(formData, "logo", { imageOnly: true });
  if (file && "error" in file) return { ok: false, error: file.error };
  const removeLogo = str(formData, "remove_logo") === "1";

  let uploaded: string | null = null;
  try {
    if (file) uploaded = await uploadFinanceFile("logos", file);
    if (id) {
      // undefined mantém o logo atual; null tira; string troca
      await updateSponsor(id, parsed.data, uploaded ?? (removeLogo ? null : undefined));
      await logAction({ actorName: session.actorName, action: "editar_patrocinador", entity: "sponsors", entityId: id });
      revalidateSponsor(id);
      return { ok: true, id };
    }
    const newId = await createSponsor({ ...parsed.data, logo_path: uploaded });
    await logAction({ actorName: session.actorName, action: "criar_patrocinador", entity: "sponsors", entityId: newId });
    revalidateSponsor();
    return { ok: true, id: newId };
  } catch {
    await removeFinanceFiles([uploaded]);
    return { ok: false, error: "Não deu pra salvar agora. Tente de novo." };
  }
}

export async function setSponsorActiveAction(id: string, active: boolean): Promise<void> {
  const session = await requireSession(MONEY);
  await setSponsorActive(id, active);
  await logAction({ actorName: session.actorName, action: active ? "reativar_patrocinador" : "inativar_patrocinador", entity: "sponsors", entityId: id });
  revalidateSponsor(id);
}

export async function deleteSponsorAction(id: string): Promise<void> {
  const session = await requireSession(MONEY);
  await deleteSponsor(id);
  await logAction({ actorName: session.actorName, action: "apagar_patrocinador", entity: "sponsors", entityId: id });
  revalidateSponsor(id);
}

/** Registra (paymentId null) ou edita um pagamento do patrocinador. */
export async function savePaymentAction(sponsorId: string, paymentId: string | null, formData: FormData): Promise<Result> {
  const session = await requireSession(MONEY);
  const parsed = paymentSchema.safeParse({
    paid_on: str(formData, "paid_on"),
    amount: str(formData, "amount"),
    payment_method: str(formData, "payment_method"),
    notes: str(formData, "notes"),
    client_request_id: str(formData, "client_request_id") || null,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  const { client_request_id, ...fields } = parsed.data;

  const file = await readFinanceFile(formData, "comprovante");
  if (file && "error" in file) return { ok: false, error: file.error };
  const removeReceipt = str(formData, "remove_receipt") === "1";

  let uploaded: string | null = null;
  try {
    if (file) uploaded = await uploadFinanceFile("patrocinios", file);
    if (paymentId) {
      await updateSponsorPayment(paymentId, fields, uploaded ?? (removeReceipt ? null : undefined));
      await logAction({ actorName: session.actorName, action: "editar_patrocinio", entity: "sponsor_payments", entityId: paymentId });
      revalidateSponsor(sponsorId);
      return { ok: true };
    }
    const saved = await createSponsorPayment(sponsorId, { ...fields, receipt_path: uploaded, created_by: session.actorName, client_request_id });
    if (!saved) {
      // o mesmo envio já tinha sido gravado (toque duplo, conexão ruim): o arquivo novo não é usado
      await removeFinanceFiles([uploaded]);
      return { ok: true, duplicate: true };
    }
    await logAction({ actorName: session.actorName, action: "registrar_patrocinio", entity: "sponsor_payments", entityId: sponsorId });
    revalidateSponsor(sponsorId);
    return { ok: true };
  } catch {
    await removeFinanceFiles([uploaded]);
    return { ok: false, error: "Não deu pra salvar agora. Tente de novo." };
  }
}

export async function deletePaymentAction(sponsorId: string, paymentId: string): Promise<void> {
  const session = await requireSession(MONEY);
  await deleteSponsorPayment(paymentId);
  await logAction({ actorName: session.actorName, action: "apagar_patrocinio", entity: "sponsor_payments", entityId: paymentId });
  revalidateSponsor(sponsorId);
}
