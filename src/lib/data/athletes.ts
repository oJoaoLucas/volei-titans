import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Athlete, AthleteSource, AthleteStatus } from "@/lib/types";
import type { AthleteFormValues } from "@/lib/validation/athlete";

export async function findAthleteByCpf(cpf: string): Promise<Athlete | null> {
  const digits = cpf.replace(/\D/g, "");
  const { data, error } = await supabaseAdmin
    .from("athletes")
    .select("*")
    .eq("cpf", digits)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function createAthlete(
  values: AthleteFormValues,
  opts: { source: AthleteSource; status: AthleteStatus; withConsents: boolean }
) {
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin
    .from("athletes")
    .insert({
      full_name: values.full_name,
      birth_date: values.birth_date,
      phone: values.phone,
      email: values.email,
      cpf: values.cpf.replace(/\D/g, ""),
      profession: values.profession,
      category_id: values.category_id,
      emergency_name: values.emergency_name,
      emergency_phone: values.emergency_phone,
      continuous_med: values.continuous_med,
      continuous_med_desc: values.continuous_med_desc,
      drug_allergy: values.drug_allergy,
      drug_allergy_desc: values.drug_allergy_desc,
      disease: values.disease,
      disease_desc: values.disease_desc,
      uniform_size: values.uniform_size,
      status: opts.status,
      source: opts.source,
      consent_lgpd_at: opts.withConsents && values.consent_lgpd ? now : null,
      consent_terms_at: opts.withConsents && values.consent_terms ? now : null,
      consent_image_at: opts.withConsents && values.consent_image ? now : null,
      approved_at: opts.status === "ativo" ? now : null,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Athlete;
}

export async function updateAthletePhoto(id: string, photoPath: string) {
  const { error } = await supabaseAdmin.from("athletes").update({ photo_path: photoPath }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function updateAthlete(id: string, values: Partial<AthleteFormValues>) {
  const patch: Record<string, unknown> = { ...values };
  if (values.cpf) patch.cpf = values.cpf.replace(/\D/g, "");
  const { data, error } = await supabaseAdmin
    .from("athletes")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Athlete;
}

export async function getAthlete(id: string): Promise<Athlete | null> {
  const { data, error } = await supabaseAdmin
    .from("athletes")
    .select("*, categories(*)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function listAthletes(filters: {
  status?: AthleteStatus;
  categoryId?: string | null;
  search?: string;
} = {}): Promise<Athlete[]> {
  let query = supabaseAdmin
    .from("athletes")
    .select("*, categories(*)")
    .order("full_name");

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.categoryId) query = query.eq("category_id", filters.categoryId);
  if (filters.search) query = query.ilike("full_name", `%${filters.search}%`);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

export async function countPendingAthletes(): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from("athletes")
    .select("id", { count: "exact", head: true })
    .eq("status", "pendente");
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function approveAthlete(id: string) {
  const { error } = await supabaseAdmin
    .from("athletes")
    .update({ status: "ativo", approved_at: new Date().toISOString(), rejection_reason: null })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function rejectAthlete(id: string, reason: string | null) {
  const { error } = await supabaseAdmin
    .from("athletes")
    .update({ status: "recusado", rejection_reason: reason })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function setAthleteStatus(id: string, status: AthleteStatus) {
  const { error } = await supabaseAdmin.from("athletes").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function listActiveAthletesByCategory(categoryId: string | null): Promise<Athlete[]> {
  let query = supabaseAdmin.from("athletes").select("*").eq("status", "ativo").order("full_name");
  if (categoryId) query = query.eq("category_id", categoryId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

export async function listBirthdaysInMonth(month: number): Promise<Athlete[]> {
  // birth_date é `date`; filtramos em memória pelo mês (poucas centenas de linhas, ok fazer client-side).
  const { data, error } = await supabaseAdmin
    .from("athletes")
    .select("*")
    .eq("status", "ativo");
  if (error) throw new Error(error.message);
  return (data as Athlete[]).filter((a) => {
    const m = Number(a.birth_date.slice(5, 7));
    return m === month;
  });
}
