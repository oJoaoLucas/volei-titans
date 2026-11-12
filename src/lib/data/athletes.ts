import "server-only";
import { deleteAthletePhoto } from "@/lib/storage/photos";
import { removeFinanceFiles } from "@/lib/storage/finance";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Athlete, AthleteSource, AthleteStatus, Category } from "@/lib/types";
import type { AthleteFormValues } from "@/lib/validation/athlete";

/** Select padrão: atleta + turmas (via tabela athlete_categories). */
const ATHLETE_SELECT = "*, athlete_categories(categories(*))";

type AthleteRow = Omit<Athlete, "categories"> & {
  athlete_categories?: { categories: Category | null }[] | null;
};

function toAthlete(row: AthleteRow): Athlete {
  const { athlete_categories, ...rest } = row;
  const categories = (athlete_categories ?? [])
    .map((ac) => ac.categories)
    .filter((c): c is Category => c !== null)
    .sort((a, b) => a.name.localeCompare(b.name));
  return { ...rest, categories };
}

/** IDs dos atletas que estão em uma turma (para filtrar listas). */
async function athleteIdsInCategory(categoryId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin
    .from("athlete_categories")
    .select("athlete_id")
    .eq("category_id", categoryId);
  if (error) throw new Error(error.message);
  return data.map((r) => r.athlete_id);
}

async function setAthleteCategories(athleteId: string, categoryIds: string[]) {
  const { error: delError } = await supabaseAdmin
    .from("athlete_categories")
    .delete()
    .eq("athlete_id", athleteId);
  if (delError) throw new Error(delError.message);

  if (categoryIds.length === 0) return;
  const { error } = await supabaseAdmin
    .from("athlete_categories")
    .insert(categoryIds.map((category_id) => ({ athlete_id: athleteId, category_id })));
  if (error) throw new Error(error.message);
}

export async function findAthleteByCpf(cpf: string): Promise<Athlete | null> {
  const digits = cpf.replace(/\D/g, "");
  const { data, error } = await supabaseAdmin
    .from("athletes")
    .select(ATHLETE_SELECT)
    .eq("cpf", digits)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toAthlete(data as unknown as AthleteRow) : null;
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
      emergency_name: values.emergency_name,
      emergency_relationship: values.emergency_relationship,
      guardian_name: values.guardian_name,
      guardian_cpf: values.guardian_cpf ? values.guardian_cpf.replace(/\D/g, "") : null,
      guardian_rg: values.guardian_rg,
      guardian_phone: values.guardian_phone,
      adult_declared_at: opts.withConsents && values.adult_declaration ? now : null,
      emergency_phone: values.emergency_phone,
      continuous_med: values.continuous_med,
      continuous_med_desc: values.continuous_med_desc,
      drug_allergy: values.drug_allergy,
      drug_allergy_desc: values.drug_allergy_desc,
      disease: values.disease,
      disease_desc: values.disease_desc,
      uniform_size: values.uniform_size,
      fee_amount: values.fee_amount,
      fee_due_day: values.fee_due_day,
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

  await setAthleteCategories(data.id, values.category_ids);
  return data as Omit<Athlete, "categories">;
}

export async function updateAthletePhoto(id: string, photoPath: string) {
  const { error } = await supabaseAdmin.from("athletes").update({ photo_path: photoPath }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function updateAthlete(id: string, values: Partial<AthleteFormValues>) {
  const { category_ids, consent_lgpd, consent_terms, consent_image, adult_declaration, ...rest } = values;
  void adult_declaration;
  void consent_lgpd;
  void consent_terms;
  void consent_image;

  const patch: Record<string, unknown> = { ...rest };
  if (rest.cpf) patch.cpf = rest.cpf.replace(/\D/g, "");
  if (rest.guardian_cpf) patch.guardian_cpf = rest.guardian_cpf.replace(/\D/g, "");

  if (Object.keys(patch).length > 0) {
    const { error } = await supabaseAdmin.from("athletes").update(patch).eq("id", id);
    if (error) throw new Error(error.message);
  }
  if (category_ids) await setAthleteCategories(id, category_ids);
}

export async function getAthlete(id: string): Promise<Athlete | null> {
  const { data, error } = await supabaseAdmin
    .from("athletes")
    .select(ATHLETE_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toAthlete(data as unknown as AthleteRow) : null;
}

export type AthleteSort = "nome" | "recentes" | "idade";

export async function listAthletes(filters: {
  status?: AthleteStatus;
  categoryId?: string | null;
  search?: string;
  sort?: AthleteSort;
} = {}): Promise<Athlete[]> {
  let query = supabaseAdmin.from("athletes").select(ATHLETE_SELECT);
  // recentes: quem se cadastrou por último primeiro; idade: do mais velho (nascimento mais antigo) ao mais novo
  query =
    filters.sort === "recentes"
      ? query.order("created_at", { ascending: false })
      : filters.sort === "idade"
        ? query.order("birth_date", { ascending: true })
        : query.order("full_name");

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.search) query = query.ilike("full_name", `%${filters.search}%`);
  if (filters.categoryId) {
    const ids = await athleteIdsInCategory(filters.categoryId);
    if (ids.length === 0) return [];
    query = query.in("id", ids);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data as unknown as AthleteRow[]).map(toAthlete);
}

/** Quantos atletas em cada situação (para os contadores das abas). */
export async function countAthletesByStatus(): Promise<Record<AthleteStatus, number>> {
  const { data, error } = await supabaseAdmin.from("athletes").select("status");
  if (error) throw new Error(error.message);
  const counts: Record<AthleteStatus, number> = { pendente: 0, ativo: 0, inativo: 0, recusado: 0 };
  for (const row of data as { status: AthleteStatus }[]) counts[row.status]++;
  return counts;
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

export async function setAthleteStatus(id: string, status: AthleteStatus) {
  const { error } = await supabaseAdmin.from("athletes").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function listActiveAthletesByCategory(categoryId: string | null): Promise<Athlete[]> {
  let query = supabaseAdmin
    .from("athletes")
    .select(ATHLETE_SELECT)
    .eq("status", "ativo")
    .order("full_name");
  if (categoryId) {
    const ids = await athleteIdsInCategory(categoryId);
    if (ids.length === 0) return [];
    query = query.in("id", ids);
  }
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data as unknown as AthleteRow[]).map(toAthlete);
}

export async function listBirthdaysInMonth(month: number): Promise<Athlete[]> {
  // birth_date é `date`; filtramos em memória pelo mês (poucas centenas de linhas, ok fazer client-side).
  const { data, error } = await supabaseAdmin
    .from("athletes")
    .select(ATHLETE_SELECT)
    .eq("status", "ativo");
  if (error) throw new Error(error.message);
  return (data as unknown as AthleteRow[]).map(toAthlete).filter((a) => {
    const m = Number(a.birth_date.slice(5, 7));
    return m === month;
  });
}

/** Quantos atletas ativos tem em cada turma (id da turma -> total). */
export async function countActiveAthletesByCategory(): Promise<Record<string, number>> {
  const { data, error } = await supabaseAdmin
    .from("athlete_categories")
    .select("category_id, athletes!inner(status)")
    .eq("athletes.status", "ativo");
  if (error) throw new Error(error.message);
  const counts: Record<string, number> = {};
  for (const row of data) counts[row.category_id] = (counts[row.category_id] ?? 0) + 1;
  return counts;
}

/**
 * Exclui o atleta de vez: presença, mensalidades e vínculos com turmas saem junto (cascade no banco)
 * e a foto é apagada do armazenamento. Não tem volta.
 */
export async function deleteAthlete(id: string) {
  const { data, error } = await supabaseAdmin.from("athletes").select("photo_path").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);

  // arquivos que o banco não apaga sozinho: atestados e fotos de avaliação (pastas com o id do atleta)
  const [certs, photos, screenings, fees] = await Promise.all([
    supabaseAdmin.from("medical_certificates").select("storage_path").eq("athlete_id", id),
    supabaseAdmin.from("assessment_photos").select("storage_path, assessments!inner(athlete_id)").eq("assessments.athlete_id", id),
    // assinatura da ficha de saúde (dado pessoal: tem que sair junto)
    supabaseAdmin.from("health_screenings").select("signature_path").eq("athlete_id", id).not("signature_path", "is", null),
    supabaseAdmin.from("monthly_fees").select("receipt_path").eq("athlete_id", id).not("receipt_path", "is", null),
  ]);

  const { error: deleteError } = await supabaseAdmin.from("athletes").delete().eq("id", id);
  if (deleteError) throw new Error(deleteError.message);

  if (data?.photo_path) await deleteAthletePhoto(data.photo_path);
  const certPaths = [
    ...(certs.data ?? []).map((c) => c.storage_path as string),
    ...(screenings.data ?? []).map((h) => h.signature_path as string),
  ];
  if (certPaths.length) await supabaseAdmin.storage.from("athlete-documents").remove(certPaths);
  const photoPaths = (photos.data ?? []).map((p) => p.storage_path as string);
  if (photoPaths.length) await supabaseAdmin.storage.from("assessment-photos").remove(photoPaths);
  await removeFinanceFiles((fees.data ?? []).map((f) => f.receipt_path as string | null));
}

/**
 * Possíveis técnicos de uma chamada: por enquanto, os atletas ativos da turma "Comissão Técnica"
 * (qualquer turma com "comiss" no nome).
 */
export async function listCoaches(): Promise<Pick<Athlete, "id" | "full_name">[]> {
  const { data: categories, error } = await supabaseAdmin.from("categories").select("id, name");
  if (error) throw new Error(error.message);
  const ids = categories.filter((c) => /comiss/i.test(c.name)).map((c) => c.id);
  if (ids.length === 0) return [];

  const lists = await Promise.all(ids.map((id) => listActiveAthletesByCategory(id)));
  const seen = new Map<string, Pick<Athlete, "id" | "full_name">>();
  for (const a of lists.flat()) seen.set(a.id, { id: a.id, full_name: a.full_name });
  return [...seen.values()].sort((a, b) => a.full_name.localeCompare(b.full_name));
}

/** Campos de uso da associação (migration 0024). */
export async function updateAssociationFields(id: string, values: { is_captain: boolean; staff_notes: string | null }) {
  const { error } = await supabaseAdmin.from("athletes").update(values).eq("id", id);
  if (error) throw new Error(error.message);
}
