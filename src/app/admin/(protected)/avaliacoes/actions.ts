"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { logAction } from "@/lib/data/audit";
import {
  checkPreviousGoals, createAssessment, deleteAssessment, getAssessment, listAthleteAssessments, saveAssessmentPayload,
  saveOpinion, setAssessmentStatus, type AssessmentPayload, type Goal, type Opinion,
} from "@/lib/data/avaliacoes";
import { SKILLS, TACTICS, TEST } from "@/lib/avaliacao/protocolo";
import { deletePhotoRow, savePhotoRow } from "@/lib/data/avaliacoes";
import { getAthlete } from "@/lib/data/athletes";
import { latestConsent } from "@/lib/data/ficha-completa";
import { PHOTO_KINDS, photoFileName, readPhoto, uploadPhoto, type PhotoKind } from "@/lib/storage/assessment-photos";
import { todayInSaoPaulo } from "@/lib/utils/format";

const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const short = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

/** Confere o que veio do celular: só testes conhecidos, números possíveis, notas 0 a 3, no máximo 10 bolas. */
function sanitize(p: AssessmentPayload): AssessmentPayload | string {
  if (!p || typeof p !== "object") return "Dados inválidos.";
  const h = p.header ?? ({} as AssessmentPayload["header"]);
  if (!isDate(h.assessed_on)) return "Data da avaliação inválida.";
  const results: AssessmentPayload["results"] = {};
  for (const [key, attempts] of Object.entries(p.results ?? {})) {
    const def = TEST[key];
    if (!def || !Array.isArray(attempts)) continue;
    results[key] = attempts
      .filter((a) => Number.isInteger(a.attempt) && a.attempt >= 1 && a.attempt <= def.attempts)
      .map((a) => ({
        attempt: a.attempt,
        value: typeof a.value === "number" && Number.isFinite(a.value) && a.value >= 0 && a.value < 10000 ? a.value : null,
        not_done_reason: short(a.not_done_reason, 120),
      }));
  }
  const skills: AssessmentPayload["skills"] = {};
  for (const s of SKILLS) {
    const v = p.skills?.[s.key];
    if (!v) continue;
    skills[s.key] = {
      scores: (Array.isArray(v.scores) ? v.scores : []).filter((n) => Number.isInteger(n) && n >= 0 && n <= 3).slice(0, 10),
      serve_type: short(v.serve_type, 20),
      technique: ["desenvolvimento", "adequada", "referencia"].includes(v.technique ?? "") ? v.technique : null,
      notes: short(v.notes, 500),
    };
  }
  const tactics: Record<string, number> = {};
  for (const [k] of TACTICS) {
    const n = p.tactics?.[k];
    if (Number.isInteger(n) && n >= 1 && n <= 5) tactics[k] = n;
  }
  const tpw = Number(h.trainings_per_week);
  return {
    header: {
      assessed_on: h.assessed_on,
      evaluator: short(h.evaluator, 80),
      position: short(h.position, 30),
      trainings_per_week: Number.isInteger(tpw) && tpw >= 0 && tpw <= 14 ? tpw : null,
      pain_today: short(h.pain_today, 500),
      conditions: short(h.conditions, 500),
      dominant_hand: ["destra", "canhota", "ambidestra"].includes(h.dominant_hand ?? "") ? h.dominant_hand : null,
      takeoff_foot: ["direito", "esquerdo", "nao_sei"].includes(h.takeoff_foot ?? "") ? h.takeoff_foot : null,
      video_link: typeof h.video_link === "string" && /^https:\/\//.test(h.video_link.trim()) ? h.video_link.trim().slice(0, 500) : null,
    },
    results,
    skills,
    tactics,
  };
}

export async function startAssessmentAction(formData: FormData) {
  const session = await requireSession();
  const athleteId = String(formData.get("athlete_id") ?? "");
  if (!/^[0-9a-f-]{36}$/.test(athleteId)) return;
  const id = await createAssessment(athleteId, todayInSaoPaulo(), session.actorName);
  await logAction({ actorName: session.actorName, action: "iniciou_avaliacao", entity: "assessments", entityId: id });
  redirect(`/admin/avaliacoes/${id}`);
}

export async function saveAssessmentAction(id: string, payload: AssessmentPayload): Promise<{ ok: boolean; error?: string; savedAt?: string }> {
  await requireSession();
  const clean = sanitize(payload);
  if (typeof clean === "string") return { ok: false, error: clean };
  const current = await getAssessment(id);
  if (!current) return { ok: false, error: "Avaliação não encontrada." };
  // fechada (e talvez já liberada pro atleta): só muda depois de "Reabrir" no resultado
  if (current.status === "fechada") return { ok: false, error: "Esta avaliação está fechada. Reabra no resultado para mudar." };
  await saveAssessmentPayload(id, clean);
  revalidatePath(`/admin/avaliacoes/${id}/resultado`);
  return { ok: true, savedAt: new Date().toISOString() };
}

/** Fecha a avaliação: confere as metas da anterior com os números de agora. */
export async function closeAssessmentAction(id: string) {
  const session = await requireSession();
  const a = await getAssessment(id);
  if (!a) return;
  await setAssessmentStatus(id, { status: "fechada" });
  const previous = (await listAthleteAssessments(a.athlete_id, { onlyClosed: true })).find((x) => x.number < a.number);
  if (previous) await checkPreviousGoals(previous, a.indicators);
  await logAction({ actorName: session.actorName, action: "fechou_avaliacao", entity: "assessments", entityId: id });
  revalidatePath("/admin/avaliacoes");
  redirect(`/admin/avaliacoes/${id}/resultado`);
}

export async function reopenAssessmentAction(id: string) {
  const session = await requireSession();
  await setAssessmentStatus(id, { status: "rascunho", released_at: null });
  await logAction({ actorName: session.actorName, action: "reabriu_avaliacao", entity: "assessments", entityId: id });
  redirect(`/admin/avaliacoes/${id}`);
}

export async function saveOpinionAction(id: string, opinion: Opinion, goals: Goal[], nextDate: string | null): Promise<{ ok: boolean; error?: string }> {
  const session = await requireSession();
  const o: Opinion = {
    level: ["iniciante", "intermediario", "avancado"].includes(opinion.level ?? "") ? opinion.level : null,
    suggested_category_id: /^[0-9a-f-]{36}$/.test(opinion.suggested_category_id ?? "") ? opinion.suggested_category_id : null,
    suggested_position: short(opinion.suggested_position, 30),
    strengths: (opinion.strengths ?? []).map((x) => x.trim().slice(0, 120)).filter(Boolean).slice(0, 3),
    improvements: (opinion.improvements ?? []).map((x) => x.trim().slice(0, 120)).filter(Boolean).slice(0, 3),
    recommendations: short(opinion.recommendations, 1000),
  };
  const g = (goals ?? []).slice(0, 6).map((x) => ({
    indicator: (x.indicator || "livre").slice(0, 60),
    description: (x.description ?? "").trim().slice(0, 200),
    target: typeof x.target === "number" && Number.isFinite(x.target) ? x.target : null,
    achieved: null,
  }));
  await saveOpinion(id, o, g, isDate(nextDate) ? nextDate : null);
  await logAction({ actorName: session.actorName, action: "salvou_parecer", entity: "assessments", entityId: id });
  revalidatePath(`/admin/avaliacoes/${id}/resultado`);
  return { ok: true };
}

export async function releaseAssessmentAction(id: string, release: boolean) {
  const session = await requireSession();
  await setAssessmentStatus(id, { released_at: release ? new Date().toISOString() : null });
  await logAction({ actorName: session.actorName, action: release ? "liberou_avaliacao" : "escondeu_avaliacao", entity: "assessments", entityId: id });
  revalidatePath(`/admin/avaliacoes/${id}/resultado`);
  revalidatePath("/atleta");
}

export async function deleteAssessmentAction(id: string) {
  const session = await requireSession();
  await deleteAssessment(id);
  await logAction({ actorName: session.actorName, action: "apagou_avaliacao", entity: "assessments", entityId: id });
  revalidatePath("/admin/avaliacoes");
}

const isKind = (k: string): k is PhotoKind => PHOTO_KINDS.some((p) => p.key === k);

/** Foto de evolução: só com a autorização de imagem para uso interno aceita na ficha. */
export async function uploadAssessmentPhotoAction(id: string, kind: string, formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const session = await requireSession();
  if (!isKind(kind)) return { ok: false, error: "Tipo de foto inválido." };
  const a = await getAssessment(id);
  if (!a) return { ok: false, error: "Avaliação não encontrada." };
  if (!(await latestConsent(a.athlete_id, "imagem_interna"))) {
    return { ok: false, error: "Este atleta não autorizou fotos de avaliação (termo de uso interno da ficha)." };
  }
  const photo = await readPhoto(formData);
  if ("error" in photo) return { ok: false, error: photo.error };
  const athlete = await getAthlete(a.athlete_id);
  const path = `${a.athlete_id}/${a.id}/${photoFileName(athlete?.full_name ?? "Atleta", a.assessed_on, kind, photo.type)}`;
  await uploadPhoto(path, photo.bytes, photo.type);
  await savePhotoRow(a.id, kind, path, session.actorName);
  await logAction({ actorName: session.actorName, action: "enviou_foto_avaliacao", entity: "assessments", entityId: id });
  revalidatePath(`/admin/avaliacoes/${id}`);
  revalidatePath(`/admin/avaliacoes/${id}/resultado`);
  return { ok: true };
}

export async function deleteAssessmentPhotoAction(id: string, kind: string): Promise<{ ok: boolean }> {
  const session = await requireSession();
  if (!isKind(kind)) return { ok: false };
  await deletePhotoRow(id, kind);
  await logAction({ actorName: session.actorName, action: "apagou_foto_avaliacao", entity: "assessments", entityId: id });
  revalidatePath(`/admin/avaliacoes/${id}`);
  return { ok: true };
}
