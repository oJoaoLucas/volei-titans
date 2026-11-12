import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ANAMNESE_VERSION, type Answers } from "@/lib/anamnese/form";

export type AnamneseKind = "completa" | "resumida";

export type Anamnese = {
  id: string;
  athlete_id: string;
  form_version: string;
  kind: AnamneseKind;
  answers: Answers;
  status: "rascunho" | "enviada";
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  review_notes: string | null;
  updated_at: string;
};

export async function getDraft(athleteId: string): Promise<Anamnese | null> {
  const { data, error } = await supabaseAdmin.from("anamnesis_responses").select("*").eq("athlete_id", athleteId).eq("status", "rascunho").maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Anamnese | null) ?? null;
}

export async function listSubmitted(athleteId: string): Promise<Anamnese[]> {
  const { data, error } = await supabaseAdmin
    .from("anamnesis_responses")
    .select("*")
    .eq("athlete_id", athleteId)
    .eq("status", "enviada")
    .order("submitted_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Anamnese[];
}

/** Rascunho salvo a cada etapa (um por atleta). */
export async function saveDraft(athleteId: string, answers: Answers, kind: AnamneseKind) {
  const draft = await getDraft(athleteId);
  const now = new Date().toISOString();
  if (draft) {
    const { error } = await supabaseAdmin.from("anamnesis_responses").update({ answers, kind, updated_at: now }).eq("id", draft.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabaseAdmin.from("anamnesis_responses").insert({ athlete_id: athleteId, answers, kind, form_version: ANAMNESE_VERSION });
    if (error) throw new Error(error.message);
  }
}

/** Envio: o rascunho vira resposta enviada (ou cria direto, se não tinha rascunho). */
export async function submitAnamnese(athleteId: string, answers: Answers, kind: AnamneseKind) {
  const draft = await getDraft(athleteId);
  const now = new Date().toISOString();
  const values = { answers, kind, status: "enviada", submitted_at: now, updated_at: now, form_version: ANAMNESE_VERSION };
  const { error } = draft
    ? await supabaseAdmin.from("anamnesis_responses").update(values).eq("id", draft.id)
    : await supabaseAdmin.from("anamnesis_responses").insert({ athlete_id: athleteId, ...values });
  if (error) throw new Error(error.message);
}

export async function markReviewed(id: string, by: string, notes: string | null) {
  const { error } = await supabaseAdmin
    .from("anamnesis_responses")
    .update({ reviewed_at: new Date().toISOString(), reviewed_by: by, review_notes: notes })
    .eq("id", id)
    .eq("status", "enviada");
  if (error) throw new Error(error.message);
}

/** Última anamnese enviada de cada atleta (lista de saúde do painel). */
export async function listLatestSubmitted(): Promise<Map<string, Anamnese>> {
  const { data, error } = await supabaseAdmin
    .from("anamnesis_responses")
    .select("*")
    .eq("status", "enviada")
    .order("submitted_at", { ascending: false });
  if (error) throw new Error(error.message);
  const out = new Map<string, Anamnese>();
  for (const r of (data ?? []) as Anamnese[]) if (!out.has(r.athlete_id)) out.set(r.athlete_id, r);
  return out;
}

/** Quem tem rascunho começado (para mostrar "em andamento"). */
export async function listDraftAthleteIds(): Promise<Set<string>> {
  const { data, error } = await supabaseAdmin.from("anamnesis_responses").select("athlete_id").eq("status", "rascunho");
  if (error) throw new Error(error.message);
  return new Set((data ?? []).map((r) => r.athlete_id as string));
}
