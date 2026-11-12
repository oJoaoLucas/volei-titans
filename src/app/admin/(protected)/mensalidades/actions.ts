"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { MONEY } from "@/lib/auth/roles";
import {
  generateMonthlyFees,
  markFeePaid,
  markFeeUnpaid,
  createManualFee,
  deleteFee,
  updateFee,
  deletePendingFeesForMonth,
} from "@/lib/data/fees";
import { getSettings } from "@/lib/data/settings";
import { logAction } from "@/lib/data/audit";
import { paymentMethodSchema } from "@/lib/validation/misc";
import { todayInSaoPaulo } from "@/lib/utils/format";
import { setFeeReceipt } from "@/lib/data/finance";
import { readFinanceFile, removeFinanceFiles, uploadFinanceFile } from "@/lib/storage/finance";

export async function generateFeesAction(yyyyMm: string) {
  const session = await requireSession(MONEY);
  const settings = await getSettings();
  const result = await generateMonthlyFees({
    yyyyMm,
    amount: Number(settings.fee_amount),
    dueDay: settings.due_day,
  });
  await logAction({
    actorName: session.actorName,
    action: "gerar_mensalidades",
    entity: "monthly_fees",
    entityId: yyyyMm,
  });
  revalidatePath("/admin/mensalidades");
  revalidatePath("/admin");
  return result;
}

/** Marca como paga. Com `formData` (campo "comprovante"), anexa o comprovante junto; o arquivo sobe antes de gravar. */
export async function markFeePaidAction(id: string, paymentMethod: string, formData?: FormData): Promise<{ ok: boolean; error?: string }> {
  const session = await requireSession(MONEY);
  const parsed = paymentMethodSchema.safeParse(paymentMethod);
  if (!parsed.success) throw new Error("Forma de pagamento inválida.");

  const file = formData ? await readFinanceFile(formData, "comprovante") : null;
  if (file && "error" in file) return { ok: false, error: file.error };

  let uploaded: string | null = null;
  try {
    if (file) uploaded = await uploadFinanceFile("mensalidades", file);
    await markFeePaid(id, { paymentMethod: parsed.data, paidAt: todayInSaoPaulo() });
    if (uploaded) await setFeeReceipt(id, uploaded);
  } catch {
    await removeFinanceFiles([uploaded]);
    return { ok: false, error: "Não deu pra salvar agora. Tente de novo." };
  }
  await logAction({ actorName: session.actorName, action: "marcar_pago", entity: "monthly_fees", entityId: id });
  if (uploaded) await logAction({ actorName: session.actorName, action: "anexar_comprovante_mensalidade", entity: "monthly_fees", entityId: id });
  revalidatePath("/admin/mensalidades");
  revalidatePath("/admin/prestacao-contas");
  revalidatePath("/admin");
  return { ok: true };
}

/** Anexa, troca (campo "comprovante") ou tira (campo "remove" = "1") o comprovante de uma mensalidade. */
export async function setFeeReceiptAction(feeId: string, formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const session = await requireSession(MONEY);
  const file = await readFinanceFile(formData, "comprovante");
  if (file && "error" in file) return { ok: false, error: file.error };
  const remove = formData.get("remove") === "1";
  if (!file && !remove) return { ok: false, error: "Escolha a foto ou o PDF do comprovante." };

  let uploaded: string | null = null;
  try {
    if (file) uploaded = await uploadFinanceFile("mensalidades", file);
    await setFeeReceipt(feeId, uploaded); // null tira o anexo
  } catch {
    await removeFinanceFiles([uploaded]);
    return { ok: false, error: "Não deu pra salvar agora. Tente de novo." };
  }
  await logAction({ actorName: session.actorName, action: "anexar_comprovante_mensalidade", entity: "monthly_fees", entityId: feeId });
  revalidatePath("/admin/mensalidades");
  revalidatePath("/admin/prestacao-contas");
  return { ok: true };
}

export async function markFeeUnpaidAction(id: string) {
  const session = await requireSession(MONEY);
  await markFeeUnpaid(id);
  await logAction({ actorName: session.actorName, action: "desfazer_pagamento", entity: "monthly_fees", entityId: id });
  revalidatePath("/admin/mensalidades");
  revalidatePath("/admin");
}

export async function createManualFeeAction(input: {
  athleteId: string;
  yyyyMm: string;
  amount: number;
  dueDate: string;
}) {
  const session = await requireSession(MONEY);
  await createManualFee({
    athlete_id: input.athleteId,
    yyyyMm: input.yyyyMm,
    amount: input.amount,
    dueDate: input.dueDate,
  });
  await logAction({
    actorName: session.actorName,
    action: "lancar_mensalidade_avulsa",
    entity: "monthly_fees",
    entityId: input.athleteId,
  });
  revalidatePath("/admin/mensalidades");
}

export async function deleteFeeAction(id: string) {
  const session = await requireSession(MONEY);
  await deleteFee(id);
  await logAction({ actorName: session.actorName, action: "excluir_mensalidade", entity: "monthly_fees", entityId: id });
  revalidatePath("/admin/mensalidades");
  revalidatePath("/admin/atletas");
  revalidatePath("/admin");
}

export async function deletePendingFeesForMonthAction(yyyyMm: string) {
  const session = await requireSession(MONEY);
  const count = await deletePendingFeesForMonth(yyyyMm);
  await logAction({
    actorName: session.actorName,
    action: "excluir_mensalidades_mes",
    entity: "monthly_fees",
    entityId: yyyyMm,
  });
  revalidatePath("/admin/mensalidades");
  revalidatePath("/admin");
  return { deleted: count };
}

export async function updateFeeAction(id: string, input: { amount: number; dueDate: string }) {
  const session = await requireSession(MONEY);
  if (!(input.amount > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)) throw new Error("Dados inválidos.");
  await updateFee(id, input);
  await logAction({ actorName: session.actorName, action: "editar_mensalidade", entity: "monthly_fees", entityId: id });
  revalidatePath("/admin/mensalidades");
  revalidatePath("/admin/atletas");
  revalidatePath("/admin");
}
