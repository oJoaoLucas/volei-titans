import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { todayInSaoPaulo } from "@/lib/utils/format";
import type { MonthlyFee, PaymentMethod } from "@/lib/types";
import { removeFinanceFiles } from "@/lib/storage/finance";

function firstDayOfMonth(yyyyMm: string): string {
  return `${yyyyMm}-01`;
}

export async function listFeesForMonth(yyyyMm: string): Promise<MonthlyFee[]> {
  const query = supabaseAdmin
    .from("monthly_fees")
    .select("*, athletes!inner(*, athlete_categories(categories(name)))")
    .eq("reference_month", firstDayOfMonth(yyyyMm));

  const { data, error } = await query.order("full_name", {
    referencedTable: "athletes",
  });
  if (error) throw new Error(error.message);
  // turma do atleta (para a planilha), no mesmo formato de `Athlete.categories`
  type Row = MonthlyFee & { athletes: (MonthlyFee["athletes"] & { athlete_categories?: { categories: { name: string } | null }[] }) | null };
  return (data as unknown as Row[]).map((f) => {
    if (!f.athletes) return f;
    const { athlete_categories, ...athlete } = f.athletes;
    const categories = (athlete_categories ?? []).map((ac) => ac.categories).filter((c): c is { name: string } => !!c);
    return { ...f, athletes: { ...athlete, categories } as unknown as MonthlyFee["athletes"] };
  });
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
    .select("id, fee_amount, fee_due_day")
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
      // cada atleta pode ter valor e vencimento próprios; senão vale o padrão das configurações
      amount: a.fee_amount !== null ? Number(a.fee_amount) : params.amount,
      due_date: a.fee_due_day ? `${params.yyyyMm}-${String(a.fee_due_day).padStart(2, "0")}` : dueDate,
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
  input: { paymentMethod: PaymentMethod; paidAt: string; receiptPath?: string | null }
) {
  const { error } = await supabaseAdmin
    .from("monthly_fees")
    .update({ status: "pago", payment_method: input.paymentMethod, paid_at: input.paidAt, ...(input.receiptPath ? { receipt_path: input.receiptPath } : {}) })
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
  const { data, error } = await supabaseAdmin.from("monthly_fees").delete().eq("id", id).select("receipt_path");
  if (error) throw new Error(error.message);
  // o comprovante do Pix não sai sozinho do armazenamento
  await removeFinanceFiles((data ?? []).map((f) => f.receipt_path as string | null));
}

/** Apaga as mensalidades ainda pendentes do mês (as já pagas ficam). Retorna quantas foram apagadas. */
export async function deletePendingFeesForMonth(yyyyMm: string): Promise<number> {
  const { data, error } = await supabaseAdmin
    .from("monthly_fees")
    .delete()
    .eq("reference_month", firstDayOfMonth(yyyyMm))
    .eq("status", "pendente")
    .select("id, receipt_path");
  if (error) throw new Error(error.message);
  await removeFinanceFiles((data ?? []).map((f) => f.receipt_path as string | null));
  return data?.length ?? 0;
}

export async function updateFee(id: string, input: { amount: number; dueDate: string }) {
  const { error } = await supabaseAdmin
    .from("monthly_fees")
    .update({ amount: input.amount, due_date: input.dueDate })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

/** Histórico completo de mensalidades de um atleta (mais recente primeiro). */
export async function listFeesForAthlete(athleteId: string): Promise<Omit<MonthlyFee, "athletes">[]> {
  const { data, error } = await supabaseAdmin
    .from("monthly_fees")
    .select("*")
    .eq("athlete_id", athleteId)
    .order("reference_month", { ascending: false });
  if (error) throw new Error(error.message);
  return data as Omit<MonthlyFee, "athletes">[];
}
