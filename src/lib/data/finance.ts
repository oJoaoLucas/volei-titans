import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { todayInSaoPaulo } from "@/lib/utils/format";
import { removeFinanceFiles } from "@/lib/storage/finance";

/* ---------- tipos ---------- */

import { EXPENSE_CATEGORIES, categoryLabel, incomeCategoryLabel } from "@/lib/finance-labels";
export { FINANCE_METHODS, EXPENSE_CATEGORIES, INCOME_CATEGORIES, methodLabel, categoryLabel, incomeCategoryLabel } from "@/lib/finance-labels";

export type Expense = {
  id: string; spent_on: string; description: string; place: string | null; amount: number; category: string;
  payment_method: string | null; receipt_path: string | null; notes: string | null; created_by: string | null; created_at: string;
};
export type OtherIncome = {
  id: string; received_on: string; description: string; source: string | null; amount: number; category: string;
  payment_method: string | null; receipt_path: string | null; notes: string | null; created_by: string | null; created_at: string;
};
export type Sponsor = {
  id: string; name: string; logo_path: string | null; contact_name: string | null; contact_phone: string | null;
  notes: string | null; active: boolean; created_at: string;
};
export type SponsorPayment = {
  id: string; sponsor_id: string; paid_on: string; amount: number; payment_method: string | null;
  receipt_path: string | null; notes: string | null; created_by: string | null; created_at: string;
};

const num = <T extends { amount: unknown }>(r: T) => ({ ...r, amount: Number(r.amount) });
const monthRange = (yyyyMm: string) => {
  const [y, m] = yyyyMm.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  return { from: `${yyyyMm}-01`, to: `${next}-01` }; // [from, to)
};

/* ---------- gastos ---------- */

export async function listExpenses(yyyyMm: string): Promise<Expense[]> {
  const { from, to } = monthRange(yyyyMm);
  const { data, error } = await supabaseAdmin.from("expenses").select("*").gte("spent_on", from).lt("spent_on", to)
    .order("spent_on", { ascending: false }).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(num) as Expense[];
}

export async function getExpense(id: string): Promise<Expense | null> {
  const { data, error } = await supabaseAdmin.from("expenses").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? (num(data) as Expense) : null;
}

export type ExpenseInput = Omit<Expense, "id" | "created_at" | "created_by" | "receipt_path">;

/** Devolve false quando o mesmo lançamento já tinha sido gravado (mesmo client_request_id). */
export async function createExpense(input: ExpenseInput & { receipt_path: string | null; created_by: string; client_request_id: string | null }): Promise<boolean> {
  const { error } = await supabaseAdmin.from("expenses").insert(input);
  if (error?.code === "23505" && input.client_request_id) return false;
  if (error) throw new Error(error.message);
  return true;
}

/** Troca o comprovante só quando vem um novo (o antigo sai do armazenamento). */
export async function updateExpense(id: string, input: ExpenseInput, newReceipt?: string | null) {
  const old = newReceipt !== undefined ? await getExpense(id) : null;
  const { error } = await supabaseAdmin.from("expenses").update({ ...input, ...(newReceipt !== undefined ? { receipt_path: newReceipt } : {}) }).eq("id", id);
  if (error) throw new Error(error.message);
  if (old?.receipt_path && old.receipt_path !== newReceipt) await removeFinanceFiles([old.receipt_path]);
}

export async function deleteExpense(id: string) {
  const old = await getExpense(id);
  const { error } = await supabaseAdmin.from("expenses").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await removeFinanceFiles([old?.receipt_path]);
}

/** Lojas e descrições já usadas, para sugerir no campo (lançar rápido sem digitar tudo de novo). */
export async function expenseSuggestions(): Promise<{ places: string[]; descriptions: string[] }> {
  const { data } = await supabaseAdmin.from("expenses").select("place, description").order("created_at", { ascending: false }).limit(200);
  const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => !!x && x.trim().length > 0).map((x) => x.trim()))].slice(0, 30);
  return { places: uniq((data ?? []).map((d) => d.place)), descriptions: uniq((data ?? []).map((d) => d.description)) };
}

/* ---------- outras entradas (rifa, evento, doação...) ---------- */

/** Tabela ainda não criada (migration 0027 não rodou): o resto do financeiro segue funcionando. */
const missingTable = (e: { code?: string } | null | undefined) => e?.code === "PGRST205" || e?.code === "42P01";

/** null = falta rodar a migration 0027. */
export async function listOtherIncomes(yyyyMm: string): Promise<OtherIncome[] | null> {
  const { from, to } = monthRange(yyyyMm);
  const { data, error } = await supabaseAdmin.from("other_incomes").select("*").gte("received_on", from).lt("received_on", to)
    .order("received_on", { ascending: false }).order("created_at", { ascending: false });
  if (missingTable(error)) return null;
  if (error) throw new Error(error.message);
  return (data ?? []).map(num) as OtherIncome[];
}

export async function getOtherIncome(id: string): Promise<OtherIncome | null> {
  const { data, error } = await supabaseAdmin.from("other_incomes").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? (num(data) as OtherIncome) : null;
}

export type OtherIncomeInput = Omit<OtherIncome, "id" | "created_at" | "created_by" | "receipt_path">;

/** Devolve false quando a mesma entrada já tinha sido gravada (mesmo client_request_id). */
export async function createOtherIncome(input: OtherIncomeInput & { receipt_path: string | null; created_by: string; client_request_id: string | null }): Promise<boolean> {
  const { error } = await supabaseAdmin.from("other_incomes").insert(input);
  if (error?.code === "23505" && input.client_request_id) return false;
  if (error) throw new Error(error.message);
  return true;
}

export async function updateOtherIncome(id: string, input: OtherIncomeInput, newReceipt?: string | null) {
  const old = newReceipt !== undefined ? await getOtherIncome(id) : null;
  const { error } = await supabaseAdmin.from("other_incomes").update({ ...input, ...(newReceipt !== undefined ? { receipt_path: newReceipt } : {}) }).eq("id", id);
  if (error) throw new Error(error.message);
  if (old?.receipt_path && old.receipt_path !== newReceipt) await removeFinanceFiles([old.receipt_path]);
}

export async function deleteOtherIncome(id: string) {
  const old = await getOtherIncome(id);
  const { error } = await supabaseAdmin.from("other_incomes").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await removeFinanceFiles([old?.receipt_path]);
}

/** De quem veio e descrições já usadas, para sugerir no campo. */
export async function otherIncomeSuggestions(): Promise<{ places: string[]; descriptions: string[] }> {
  const { data } = await supabaseAdmin.from("other_incomes").select("source, description").order("created_at", { ascending: false }).limit(200);
  const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => !!x && x.trim().length > 0).map((x) => x.trim()))].slice(0, 30);
  return { places: uniq((data ?? []).map((d) => d.source)), descriptions: uniq((data ?? []).map((d) => d.description)) };
}

/* ---------- patrocinadores ---------- */

export async function listSponsors(): Promise<(Sponsor & { total_year: number; last_paid_on: string | null })[]> {
  const year = todayInSaoPaulo().slice(0, 4);
  const [{ data: sponsors, error }, { data: pays, error: pErr }] = await Promise.all([
    supabaseAdmin.from("sponsors").select("*").order("active", { ascending: false }).order("name"),
    supabaseAdmin.from("sponsor_payments").select("sponsor_id, amount, paid_on"),
  ]);
  if (error) throw new Error(error.message);
  if (pErr) throw new Error(pErr.message);
  return ((sponsors ?? []) as Sponsor[]).map((s) => {
    const mine = (pays ?? []).filter((p) => p.sponsor_id === s.id);
    return {
      ...s,
      total_year: mine.filter((p) => String(p.paid_on).startsWith(year)).reduce((a, p) => a + Number(p.amount), 0),
      last_paid_on: mine.map((p) => p.paid_on as string).sort().pop() ?? null,
    };
  });
}

export async function getSponsor(id: string): Promise<(Sponsor & { payments: SponsorPayment[] }) | null> {
  const [{ data: s, error }, { data: pays, error: pErr }] = await Promise.all([
    supabaseAdmin.from("sponsors").select("*").eq("id", id).maybeSingle(),
    supabaseAdmin.from("sponsor_payments").select("*").eq("sponsor_id", id).order("paid_on", { ascending: false }),
  ]);
  if (error) throw new Error(error.message);
  if (pErr) throw new Error(pErr.message);
  if (!s) return null;
  return { ...(s as Sponsor), payments: (pays ?? []).map(num) as SponsorPayment[] };
}

export type SponsorInput = Pick<Sponsor, "name" | "contact_name" | "contact_phone" | "notes" | "active">;

export async function createSponsor(input: SponsorInput & { logo_path: string | null }): Promise<string> {
  const { data, error } = await supabaseAdmin.from("sponsors").insert(input).select("id").single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

/** newLogo: undefined = mantém; null = tira o logo; string = troca. */
export async function updateSponsor(id: string, input: SponsorInput, newLogo?: string | null) {
  const { data: old } = await supabaseAdmin.from("sponsors").select("logo_path").eq("id", id).maybeSingle();
  const { error } = await supabaseAdmin.from("sponsors").update({ ...input, ...(newLogo !== undefined ? { logo_path: newLogo } : {}) }).eq("id", id);
  if (error) throw new Error(error.message);
  if (newLogo !== undefined && old?.logo_path && old.logo_path !== newLogo) await removeFinanceFiles([old.logo_path]);
}

/** Inativa ou reativa. É o caminho de quem já pagou: os pagamentos continuam no caixa dos meses passados. */
export async function setSponsorActive(id: string, active: boolean) {
  const { error } = await supabaseAdmin.from("sponsors").update({ active }).eq("id", id);
  if (error) throw new Error(error.message);
}

/** Apaga o patrocinador e os arquivos. Só para quem não tem pagamento (quem tem, inativa). */
export async function deleteSponsor(id: string) {
  const s = await getSponsor(id);
  if (!s) return;
  // apagar levaria os pagamentos junto (cascade) e mudaria o saldo de meses já prestados
  if (s.payments.length > 0) throw new Error("Este patrocinador tem pagamentos. Inative em vez de apagar.");
  const { error } = await supabaseAdmin.from("sponsors").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await removeFinanceFiles([s.logo_path, ...s.payments.map((p) => p.receipt_path)]);
}

export type SponsorPaymentInput = Pick<SponsorPayment, "paid_on" | "amount" | "payment_method" | "notes">;

/** Devolve false quando o mesmo pagamento já tinha sido gravado (mesmo client_request_id). */
export async function createSponsorPayment(sponsorId: string, input: SponsorPaymentInput & { receipt_path: string | null; created_by: string; client_request_id: string | null }): Promise<boolean> {
  const { error } = await supabaseAdmin.from("sponsor_payments").insert({ sponsor_id: sponsorId, ...input });
  if (error?.code === "23505" && input.client_request_id) return false;
  if (error) throw new Error(error.message);
  return true;
}

export async function updateSponsorPayment(id: string, input: SponsorPaymentInput, newReceipt?: string | null) {
  const { data: old } = await supabaseAdmin.from("sponsor_payments").select("receipt_path").eq("id", id).maybeSingle();
  const { error } = await supabaseAdmin.from("sponsor_payments").update({ ...input, ...(newReceipt !== undefined ? { receipt_path: newReceipt } : {}) }).eq("id", id);
  if (error) throw new Error(error.message);
  if (newReceipt !== undefined && old?.receipt_path && old.receipt_path !== newReceipt) await removeFinanceFiles([old.receipt_path]);
}

export async function deleteSponsorPayment(id: string) {
  const { data: old } = await supabaseAdmin.from("sponsor_payments").select("receipt_path").eq("id", id).maybeSingle();
  const { error } = await supabaseAdmin.from("sponsor_payments").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await removeFinanceFiles([old?.receipt_path]);
}

/* ---------- comprovante da mensalidade ---------- */

export async function setFeeReceipt(feeId: string, receiptPath: string | null) {
  const { data: old } = await supabaseAdmin.from("monthly_fees").select("receipt_path").eq("id", feeId).maybeSingle();
  const { error } = await supabaseAdmin.from("monthly_fees").update({ receipt_path: receiptPath }).eq("id", feeId);
  if (error) throw new Error(error.message);
  if (old?.receipt_path && old.receipt_path !== receiptPath) await removeFinanceFiles([old.receipt_path]);
}

/* ---------- prestação de contas ---------- */

export type CashEntry = { date: string; kind: "mensalidade" | "patrocinio" | "entrada" | "gasto"; who: string; detail: string; method: string | null; amount: number; receipt_path: string | null };

/**
 * Livro caixa do mês (regime de caixa: vale a data em que o dinheiro entrou ou saiu).
 * Mensalidade entra pela data do pagamento; patrocínio pela data do pagamento; gasto pela data do gasto.
 * Saldo anterior = tudo que entrou menos tudo que saiu antes do mês (desde o começo do sistema).
 */
/** Soma uma coluna de valores paginando (a API devolve no máximo 1000 linhas por vez). */
async function sumPaged(build: (from: number, to: number) => PromiseLike<{ data: { amount: unknown }[] | null; error: { message: string } | null }>): Promise<number> {
  let total = 0;
  for (let start = 0; ; start += 1000) {
    const { data, error } = await build(start, start + 999);
    if (error) throw new Error(error.message);
    total += (data ?? []).reduce((a, r) => a + Number(r.amount), 0);
    if (!data || data.length < 1000) return total;
  }
}

// mesmo dia: entradas antes das saídas, sempre na mesma ordem (o Nº da planilha e do .zip precisa bater)
const KIND_ORDER = { mensalidade: 0, patrocinio: 1, entrada: 2, gasto: 3 } as const;

export async function cashBook(yyyyMm: string) {
  const { from, to } = monthRange(yyyyMm);
  const [fees, pays, exps, prevFees, prevPays, prevExps, monthFees, incs, prevIncs] = await Promise.all([
    supabaseAdmin.from("monthly_fees").select("amount, paid_at, payment_method, receipt_path, reference_month, athletes(full_name)").eq("status", "pago").gte("paid_at", from).lt("paid_at", to),
    supabaseAdmin.from("sponsor_payments").select("amount, paid_on, payment_method, receipt_path, notes, sponsors(name)").gte("paid_on", from).lt("paid_on", to),
    supabaseAdmin.from("expenses").select("*").gte("spent_on", from).lt("spent_on", to),
    sumPaged((a, b) => supabaseAdmin.from("monthly_fees").select("amount").eq("status", "pago").lt("paid_at", from).order("id").range(a, b)),
    sumPaged((a, b) => supabaseAdmin.from("sponsor_payments").select("amount").lt("paid_on", from).order("id").range(a, b)),
    sumPaged((a, b) => supabaseAdmin.from("expenses").select("amount").lt("spent_on", from).order("id").range(a, b)),
    // situação das mensalidades com referência neste mês (quem pagou e quem não pagou)
    supabaseAdmin.from("monthly_fees").select("amount, status, due_date, paid_at, payment_method, receipt_path, athletes(full_name)").eq("reference_month", from),
    supabaseAdmin.from("other_incomes").select("*").gte("received_on", from).lt("received_on", to),
    // sem a tabela (migration 0027 pendente) as outras entradas contam como zero
    sumPaged((a, b) => supabaseAdmin.from("other_incomes").select("amount").lt("received_on", from).order("id").range(a, b)).catch((e: Error) => {
      if (/other_incomes/.test(e.message) && /schema cache|does not exist/.test(e.message)) return 0;
      throw e;
    }),
  ]);
  if (incs.error && !missingTable(incs.error)) throw new Error(incs.error.message);
  for (const r of [fees, pays, exps, monthFees]) if (r.error) throw new Error(r.error.message);

  type FeeRow = { amount: unknown; paid_at: string; payment_method: string | null; receipt_path: string | null; reference_month: string; athletes: { full_name: string } | null };
  type PayRow = { amount: unknown; paid_on: string; payment_method: string | null; receipt_path: string | null; notes: string | null; sponsors: { name: string } | null };
  const entries: CashEntry[] = [
    ...((fees.data ?? []) as unknown as FeeRow[]).map((f) => ({
      date: f.paid_at.slice(0, 10), kind: "mensalidade" as const, who: f.athletes?.full_name ?? "Atleta",
      detail: `Mensalidade ${f.reference_month.slice(5, 7)}/${f.reference_month.slice(0, 4)}`, method: f.payment_method, amount: Number(f.amount), receipt_path: f.receipt_path,
    })),
    ...((pays.data ?? []) as unknown as PayRow[]).map((p) => ({
      date: p.paid_on, kind: "patrocinio" as const, who: p.sponsors?.name ?? "Patrocinador", detail: p.notes || "Patrocínio",
      method: p.payment_method, amount: Number(p.amount), receipt_path: p.receipt_path,
    })),
    ...((incs.data ?? []) as OtherIncome[]).map((e) => ({
      date: e.received_on, kind: "entrada" as const, who: e.source || "-", detail: `${e.description} (${incomeCategoryLabel(e.category)})`,
      method: e.payment_method, amount: Number(e.amount), receipt_path: e.receipt_path,
    })),
    ...((exps.data ?? []) as Expense[]).map((e) => ({
      date: e.spent_on, kind: "gasto" as const, who: e.place || "-", detail: `${e.description} (${categoryLabel(e.category)})`,
      method: e.payment_method, amount: -Number(e.amount), receipt_path: e.receipt_path,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date) || KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.who.localeCompare(b.who) || a.amount - b.amount || a.detail.localeCompare(b.detail));

  const opening = prevFees + prevPays + prevIncs - prevExps;
  const inFees = entries.filter((e) => e.kind === "mensalidade").reduce((a, e) => a + e.amount, 0);
  const inSponsors = entries.filter((e) => e.kind === "patrocinio").reduce((a, e) => a + e.amount, 0);
  const inOther = entries.filter((e) => e.kind === "entrada").reduce((a, e) => a + e.amount, 0);
  const out = -entries.filter((e) => e.kind === "gasto").reduce((a, e) => a + e.amount, 0);
  type MonthFee = { amount: unknown; status: string; due_date: string; paid_at: string | null; payment_method: string | null; receipt_path: string | null; athletes: { full_name: string } | null };
  const feesOfMonth = ((monthFees.data ?? []) as unknown as MonthFee[])
    .map((f) => ({ name: f.athletes?.full_name ?? "Atleta", amount: Number(f.amount), status: f.status, due_date: f.due_date, paid_at: f.paid_at, method: f.payment_method, receipt_path: f.receipt_path }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const byCategory = EXPENSE_CATEGORIES.map(([k, l]) => ({
    key: k, label: l.split(" (")[0],
    total: ((exps.data ?? []) as Expense[]).filter((e) => e.category === k).reduce((a, e) => a + Number(e.amount), 0),
  })).filter((c) => c.total > 0);

  return { opening, inFees, inSponsors, inOther, out, closing: opening + inFees + inSponsors + inOther - out, entries, feesOfMonth, byCategory, incomesReady: !missingTable(incs.error) };
}
