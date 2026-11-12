import "server-only";
import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { TERMS, TERMS_VERSION, termText, type ConsentKind } from "@/lib/terms-v2";

export type CertificateStatus = "entregue" | "pendente" | "nao_exigido";

export type HealthScreening = {
  id: string;
  athlete_id: string;
  form_version: string;
  answers: Record<string, boolean | null>;
  any_yes: boolean;
  details: string | null;
  certificate_status: CertificateStatus;
  signed_at: string;
  valid_until: string;
  signed_by_name: string;
  signed_by_cpf: string;
  /** caminho da assinatura desenhada (bucket athlete-documents); null em fichas antigas */
  signature_path?: string | null;
};

export type MedicalCertificate = {
  id: string;
  athlete_id: string;
  screening_id: string | null;
  storage_path: string;
  doctor_name: string | null;
  doctor_crm: string | null;
  issued_on: string | null;
  uploaded_by: string;
  created_at: string;
};

export type Consent = {
  id: string;
  kind: ConsentKind;
  accepted: boolean;
  terms_version: string;
  accepted_by_name: string;
  relationship: string | null;
  created_at: string;
};

export type FichaStatus = {
  screening: HealthScreening | null;
  /** triagem dentro da validade (12 meses) */
  valid: boolean;
  /** vence em até 30 dias */
  expiringSoon: boolean;
  certificates: MedicalCertificate[];
  /** último aceite de cada termo */
  consents: Partial<Record<ConsentKind, Consent>>;
  /** ficha completa na versão atual dos termos */
  complete: boolean;
  /** o que falta, em frases curtas para o atleta e a comissão */
  pending: string[];
};

export function sha256(text: string) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function addMonths(date: string, months: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

export async function getFichaStatus(
  athlete: { id: string; rg?: string | null; address_cep?: string | null },
  today: string
): Promise<FichaStatus> {
  const [scr, certs, cons] = await Promise.all([
    supabaseAdmin.from("health_screenings").select("*").eq("athlete_id", athlete.id).order("signed_at", { ascending: false }).limit(1),
    supabaseAdmin.from("medical_certificates").select("*").eq("athlete_id", athlete.id).order("created_at", { ascending: false }),
    supabaseAdmin.from("consents").select("id, kind, accepted, terms_version, accepted_by_name, relationship, created_at").eq("athlete_id", athlete.id).order("created_at", { ascending: false }),
  ]);
  for (const r of [scr, certs, cons]) if (r.error) throw new Error(r.error.message);

  const screening = ((scr.data ?? [])[0] as HealthScreening | undefined) ?? null;
  const consents: Partial<Record<ConsentKind, Consent>> = {};
  for (const c of (cons.data ?? []) as Consent[]) consents[c.kind] ??= c;

  const valid = !!screening && screening.valid_until >= today;
  const expiringSoon = valid && screening!.valid_until <= addMonths(today, 1);
  const pending: string[] = [];
  if (!athlete.rg || !athlete.address_cep) pending.push("Completar RG e endereço");
  if (!screening) pending.push("Responder a triagem de saúde");
  else if (!valid) pending.push("Renovar a ficha (venceu)");
  const missingTerms = TERMS.filter((t) => t.required && !(consents[t.kind]?.accepted && consents[t.kind]?.terms_version === TERMS_VERSION));
  if (missingTerms.length) pending.push("Aceitar os termos");
  if (valid && screening!.certificate_status === "pendente") pending.push("Enviar o atestado médico");

  return {
    screening,
    valid,
    expiringSoon,
    certificates: (certs.data ?? []) as MedicalCertificate[],
    consents,
    complete: pending.length === 0,
    pending,
  };
}

/** Última triagem de cada atleta (lista de saúde do painel), numa consulta só. */
export async function listLatestScreenings(): Promise<Map<string, { any_yes: boolean; certificate_status: CertificateStatus; valid_until: string }>> {
  const { data, error } = await supabaseAdmin
    .from("health_screenings")
    .select("athlete_id, valid_until, certificate_status, any_yes, signed_at")
    .order("signed_at", { ascending: false });
  if (error) throw new Error(error.message);
  const out = new Map<string, { any_yes: boolean; certificate_status: CertificateStatus; valid_until: string }>();
  for (const s of data ?? []) if (!out.has(s.athlete_id)) out.set(s.athlete_id, s);
  return out;
}

export type FichaSubmission = {
  athleteId: string;
  athlete: {
    rg: string;
    address_cep: string;
    address_street: string;
    address_number: string;
    address_complement: string | null;
    address_district: string;
    address_city: string;
    address_state: string;
  };
  answers: Record<string, boolean | null>;
  anyYes: boolean;
  details: string | null;
  certificateStatus: CertificateStatus;
  signer: { name: string; cpf: string; relationship: string | null; isGuardian: boolean };
  accepted: Partial<Record<ConsentKind, boolean>>;
  meta: { ip: string | null; userAgent: string | null };
  today: string;
  signaturePath: string;
};

/** Grava a ficha completa: dados, triagem (vale 12 meses) e um aceite por termo. */
export async function saveFicha(input: FichaSubmission): Promise<string> {
  const { error: upErr } = await supabaseAdmin.from("athletes").update(input.athlete).eq("id", input.athleteId);
  if (upErr) throw new Error(upErr.message);

  const { data, error } = await supabaseAdmin
    .from("health_screenings")
    .insert({
      athlete_id: input.athleteId,
      form_version: "triagem-2026-11",
      answers: input.answers,
      any_yes: input.anyYes,
      details: input.details,
      certificate_status: input.certificateStatus,
      valid_until: addMonths(input.today, 12),
      signed_by_name: input.signer.name,
      signed_by_cpf: input.signer.cpf,
      ip: input.meta.ip,
      user_agent: input.meta.userAgent,
      signature_path: input.signaturePath,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  const declaration: ConsentKind = input.signer.isGuardian ? "responsavel_legal" : "maioridade";
  const rows = (Object.entries(input.accepted) as [ConsentKind, boolean][])
    .concat([[declaration, true]])
    .map(([kind, accepted]) => ({
      athlete_id: input.athleteId,
      kind,
      accepted,
      terms_version: TERMS_VERSION,
      text_hash: sha256(termText(kind)),
      accepted_by_name: input.signer.name,
      accepted_by_cpf: input.signer.cpf,
      relationship: input.signer.relationship,
      ip: input.meta.ip,
      user_agent: input.meta.userAgent,
    }));
  const { error: cErr } = await supabaseAdmin.from("consents").insert(rows);
  if (cErr) throw new Error(cErr.message);
  return data.id as string;
}

export async function addCertificate(input: {
  athleteId: string;
  screeningId: string | null;
  storagePath: string;
  doctorName: string | null;
  doctorCrm: string | null;
  issuedOn: string | null;
  uploadedBy: string;
}) {
  const { error } = await supabaseAdmin.from("medical_certificates").insert({
    athlete_id: input.athleteId,
    screening_id: input.screeningId,
    storage_path: input.storagePath,
    doctor_name: input.doctorName,
    doctor_crm: input.doctorCrm,
    issued_on: input.issuedOn,
    uploaded_by: input.uploadedBy,
  });
  if (error) throw new Error(error.message);
  if (input.screeningId) {
    const { error: e2 } = await supabaseAdmin.from("health_screenings").update({ certificate_status: "entregue" }).eq("id", input.screeningId);
    if (e2) throw new Error(e2.message);
  }
}

/** Tudo que o sistema guarda do atleta, para entregar quando ele pedir (LGPD, art. 18). */
export async function exportAthleteData(athleteId: string) {
  const tables = [
    ["atleta", supabaseAdmin.from("athletes").select("*").eq("id", athleteId)],
    ["turmas", supabaseAdmin.from("athlete_categories").select("category_id, categories(name)").eq("athlete_id", athleteId)],
    ["presencas", supabaseAdmin.from("attendance").select("status, trainings(date)").eq("athlete_id", athleteId)],
    ["mensalidades", supabaseAdmin.from("monthly_fees").select("*").eq("athlete_id", athleteId)],
    ["triagens_de_saude", supabaseAdmin.from("health_screenings").select("*").eq("athlete_id", athleteId)],
    ["atestados", supabaseAdmin.from("medical_certificates").select("doctor_name, doctor_crm, issued_on, created_at").eq("athlete_id", athleteId)],
    ["aceites", supabaseAdmin.from("consents").select("kind, accepted, terms_version, accepted_by_name, relationship, created_at").eq("athlete_id", athleteId)],
    ["avaliacoes_tecnicas", supabaseAdmin.from("athlete_evaluations").select("*, athlete_evaluation_scores(*)").eq("athlete_id", athleteId)],
    ["medidas_fisicas", supabaseAdmin.from("athlete_measurements").select("*").eq("athlete_id", athleteId)],
  ] as const;
  const out: Record<string, unknown> = { gerado_em: new Date().toISOString() };
  for (const [name, query] of tables) {
    const { data, error } = await query;
    out[name] = error ? { erro: error.message } : data;
  }
  return out;
}

/** Último aceite de um termo (ex.: autorização de imagem para uso interno antes de tirar foto). */
export async function latestConsent(athleteId: string, kind: ConsentKind): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from("consents")
    .select("accepted")
    .eq("athlete_id", athleteId)
    .eq("kind", kind)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) throw new Error(error.message);
  return data?.[0]?.accepted === true;
}
