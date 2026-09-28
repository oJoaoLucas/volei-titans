import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { todayInSaoPaulo } from "@/lib/utils/format";
import type { MonthlyFee, PaymentMethod } from "@/lib/types";

function firstDayOfMonth(yyyyMm: string): string {
  return `${yyyyMm}-01`;
}

export async function listFeesForMonth(yyyyMm: string): Promise<MonthlyFee[]> {
  const query = supabaseAdmin
    .from("monthly_fees")
    .select("*, athletes!inner(*)")
    .eq("reference_month", firstDayOfMonth(yyyyMm));

  const { data, error } = await query.order("full_name", {
    referencedTable: "athletes",
  });
  if (error) throw new Error(error.message);
  return data as unknown as MonthlyFee[];
}

export async function generateMonthlyFees(params: {
  yyyyMm: string;
  amount: number;
  dueDay: number;
}) {
  const referenceMonth = firstDayOfMonth(params.yyyyMm);
  const dueDate = `${params.yyyyMm}-${String(params.dueDay).padStart(2, "0")}`;

  const { data: activeAthletes, error: athletesError } = await supabaseAdmin
    .from("athletes")
    .select("id")
    .eq("status", "ativo");
  if (athletesError) throw new Error(athletesError.message);

  const { data: existing, error: existingError } = await supabaseAdmin
    .from("monthly_fees")
    .select("athlete_id")
    .eq("reference_month", referenceMonth);
  if (existingError) throw new Error(existingError.message);

  const existingIds = new Set((existing ?? []).map((f) => f.athlete_id));
  const toInsert = (activeAthletes ?? [])
    .filter((a) => !existingIds.has(a.id))
    .map((a) => ({
      athlete_id: a.id,
      reference_month: referenceMonth,
      amount: params.amount,
      due_date: dueDate,
      status: "pendente" as const,
    }));

  if (toInsert.length === 0) return { created: 0 };

  const { error: insertError } = await supabaseAdmin.from("monthly_fees").insert(toInsert);
  if (insertError) throw new Error(insertError.message);
  return { created: toInsert.length };
}

export async function createManualFee(input: {
  athlete_id: string;
  yyyyMm: string;
  amount: number;
  dueDate: string;
}) {
  const { error } = await supabaseAdmin.from("monthly_fees").insert({
    athlete_id: input.athlete_id,
    reference_month: firstDayOfMonth(input.yyyyMm),
    amount: input.amount,
    due_date: input.dueDate,
    status: "pendente",
  });
  if (error) throw new Error(error.message);
}

export async function markFeePaid(
  id: string,
  input: { paymentMethod: PaymentMethod; paidAt: string }
) {
  const { error } = await supabaseAdmin
    .from("monthly_fees")
    .update({ status: "pago", payment_method: input.paymentMethod, paid_at: input.paidAt })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function markFeeUnpaid(id: string) {
  const { error } = await supabaseAdmin
    .from("monthly_fees")
    .update({ status: "pendente", payment_method: null, paid_at: null })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function getFeesSummaryForMonth(yyyyMm: string) {
  const fees = await listFeesForMonth(yyyyMm);
  const today = todayInSaoPaulo();

  let received = 0;
  let pending = 0;
  let overdueCount = 0;
  const overdue: MonthlyFee[] = [];

  for (const fee of fees) {
    const amount = Number(fee.amount);
    if (fee.status === "pago") {
      received += amount;
    } else {
      pending += amount;
      if (fee.due_date < today) {
        overdueCount++;
        overdue.push(fee);
      }
    }
  }

  return { received, pending, overdueCount, overdue, all: fees };
}

export async function deleteFee(id: string) {
  const { error } = await supabaseAdmin.from("monthly_fees").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** Apaga as mensalidades ainda pendentes do mês (as já pagas ficam). Retorna quantas foram apagadas. */
export async function deletePendingFeesForMonth(yyyyMm: string): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from("monthly_fees")
    .delete()
    .eq("reference_month", firstDayOfMonth(yyyyMm))
    .eq("status", "pendente")
    .select("id");
  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}
