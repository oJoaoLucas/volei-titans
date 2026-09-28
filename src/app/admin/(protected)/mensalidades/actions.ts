"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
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

export async function generateFeesAction(yyyyMm: string) {
  const session = await requireSession();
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

export async function markFeePaidAction(id: string, paymentMethod: string) {
  const session = await requireSession();
  const parsed = paymentMethodSchema.safeParse(paymentMethod);
  if (!parsed.success) throw new Error("Forma de pagamento inválida.");

  await markFeePaid(id, { paymentMethod: parsed.data, paidAt: todayInSaoPaulo() });
  await logAction({ actorName: session.actorName, action: "marcar_pago", entity: "monthly_fees", entityId: id });
  revalidatePath("/admin/mensalidades");
  revalidatePath("/admin");
}

export async function markFeeUnpaidAction(id: string) {
  const session = await requireSession();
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
  const session = await requireSession();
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
  const session = await requireSession();
  await deleteFee(id);
  await logAction({ actorName: session.actorName, action: "excluir_mensalidade", entity: "monthly_fees", entityId: id });
  revalidatePath("/admin/mensalidades");
  revalidatePath("/admin/atletas");
  revalidatePath("/admin");
}

export async function deletePendingFeesForMonthAction(yyyyMm: string) {
  const session = await requireSession();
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
  const session = await requireSession();
  if (!(input.amount > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)) throw new Error("Dados inválidos.");
  await updateFee(id, input);
  await logAction({ actorName: session.actorName, action: "editar_mensalidade", entity: "monthly_fees", entityId: id });
  revalidatePath("/admin/mensalidades");
  revalidatePath("/admin/atletas");
  revalidatePath("/admin");
}
