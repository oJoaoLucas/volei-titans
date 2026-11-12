import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { computeIndicators, SKILLS, TESTS, type Attempt, type Indicators, type SkillKey } from "@/lib/avaliacao/protocolo";
import { photoUrls, removePhotos, type PhotoKind } from "@/lib/storage/assessment-photos";

export type Assessment = {
  id: string;
  athlete_id: string;
  number: number;
  kind: "inicial" | "reavaliacao";
  assessed_on: string;
  evaluator: string | null;
  position: string | null;
  trainings_per_week: number | null;
  pain_today: string | null;
  conditions: string | null;
  status: "rascunho" | "fechada";
  released_at: string | null;
  next_date: string | null;
  video_link: string | null;
  dominant_hand: string | null;
  takeoff_foot: string | null;
  created_at: string;
  updated_at: string;
};

export type SkillRow = { skill: SkillKey; scores: number[]; serve_type: string | null; technique: string | null; notes: string | null };
export type Opinion = {
  level: string | null;
  suggested_category_id: string | null;
  suggested_position: string | null;
  strengths: string[];
  improvements: string[];
  recommendations: string | null;
};
export type Goal = { id?: string; indicator: string; description: string; target: number | null; achieved: boolean | null };

/** Tudo que o modo quadra edita (o celular guarda uma cópia enquanto está sem sinal). */
export type AssessmentPayload = {
  header: Pick<Assessment, "assessed_on" | "evaluator" | "position" | "trainings_per_week" | "pain_today" | "conditions" | "video_link" | "dominant_hand" | "takeoff_foot">;
  results: Record<string, Attempt[]>;
  skills: Partial<Record<SkillKey, Omit<SkillRow, "skill">>>;
  tactics: Record<string, number>;
};

export type FullAssessment = Assessment & {
  payload: AssessmentPayload;
  opinion: Opinion | null;
  goals: Goal[];
  indicators: Indicators;
};

export const HANDS = ["destra", "canhota", "ambidestra"];
export const FEET = ["direito", "esquerdo", "nao_sei"];

export async function createAssessment(athleteId: string, assessedOn: string, evaluator: string): Promise<string> {
  // já tem uma em andamento (toque duplo, ou outro aparelho começou): continua nela em vez de criar outra
  const { data: draft } = await supabaseAdmin.from("assessments").select("id").eq("athlete_id", athleteId).eq("status", "rascunho").limit(1);
  if (draft?.[0]) return draft[0].id as string;
  const { data: last } = await supabaseAdmin.from("assessments").select("number").eq("athlete_id", athleteId).order("number", { ascending: false }).limit(1);
  const number = ((last?.[0]?.number as number | undefined) ?? 0) + 1;
  // mão dominante e pé de impulsão já vêm da última anamnese (o professor confere na quadra)
  const { data: an } = await supabaseAdmin.from("anamnesis_responses").select("answers").eq("athlete_id", athleteId).eq("status", "enviada")
    .order("submitted_at", { ascending: false }).limit(1);
  const ans = (an?.[0]?.answers ?? {}) as Record<string, unknown>;
  const pick = (v: unknown, ok: string[]) => (typeof v === "string" && ok.includes(v) ? v : null);
  const { data, error } = await supabaseAdmin
    .from("assessments")
    .insert({ athlete_id: athleteId, number, kind: number === 1 ? "inicial" : "reavaliacao", assessed_on: assessedOn, evaluator,
      dominant_hand: pick(ans.mao, HANDS), takeoff_foot: pick(ans.pe, FEET) })
    .select("id")
    .single();
  if (error) {
    // dois toques ao mesmo tempo: o banco barra o segundo rascunho (índice único); usa o que entrou
    if (error.code === "23505") {
      const { data: again } = await supabaseAdmin.from("assessments").select("id").eq("athlete_id", athleteId).eq("status", "rascunho").limit(1);
      if (again?.[0]) return again[0].id as string;
    }
    throw new Error(error.message);
  }
  return data.id as string;
}

async function loadParts(ids: string[]) {
  const [res, sk, tac, op, go] = await Promise.all([
    supabaseAdmin.from("assessment_results").select("*").in("assessment_id", ids),
    supabaseAdmin.from("assessment_skills").select("*").in("assessment_id", ids),
    supabaseAdmin.from("assessment_tactics").select("*").in("assessment_id", ids),
    supabaseAdmin.from("assessment_opinions").select("*").in("assessment_id", ids),
    supabaseAdmin.from("assessment_goals").select("*").in("assessment_id", ids),
  ]);
  for (const r of [res, sk, tac, op, go]) if (r.error) throw new Error(r.error.message);
  return { res: res.data ?? [], sk: sk.data ?? [], tac: tac.data ?? [], op: op.data ?? [], go: go.data ?? [] };
}

function assemble(a: Assessment, parts: Awaited<ReturnType<typeof loadParts>>): FullAssessment {
  const results: Record<string, Attempt[]> = {};
  for (const r of parts.res.filter((x) => x.assessment_id === a.id)) {
    (results[r.test_key] ??= []).push({ attempt: r.attempt, value: r.value === null ? null : Number(r.value), not_done_reason: r.not_done_reason });
  }
  for (const k of Object.keys(results)) results[k].sort((x, y) => x.attempt - y.attempt);
  const skills: AssessmentPayload["skills"] = {};
  for (const s of parts.sk.filter((x) => x.assessment_id === a.id)) {
    skills[s.skill as SkillKey] = { scores: s.scores ?? [], serve_type: s.serve_type, technique: s.technique, notes: s.notes };
  }
  const tactics: Record<string, number> = {};
  for (const t of parts.tac.filter((x) => x.assessment_id === a.id)) tactics[t.criterion] = t.score;
  const opinion = (parts.op.find((x) => x.assessment_id === a.id) as Opinion | undefined) ?? null;
  const goals = parts.go.filter((x) => x.assessment_id === a.id).map((g) => ({ ...g, target: g.target === null ? null : Number(g.target) })) as Goal[];
  const skillScores = Object.fromEntries(Object.entries(skills).map(([k, v]) => [k, v?.scores ?? []]));
  return {
    ...a,
    payload: {
      header: { assessed_on: a.assessed_on, evaluator: a.evaluator, position: a.position, trainings_per_week: a.trainings_per_week, pain_today: a.pain_today, conditions: a.conditions, video_link: a.video_link, dominant_hand: a.dominant_hand ?? null, takeoff_foot: a.takeoff_foot ?? null },
      results,
      skills,
      tactics,
    },
    opinion,
    goals,
    indicators: computeIndicators(results, skillScores, tactics),
  };
}

export async function getAssessment(id: string): Promise<FullAssessment | null> {
  const { data, error } = await supabaseAdmin.from("assessments").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return assemble(data as Assessment, await loadParts([id]));
}

/** Avaliações de um atleta, da mais nova para a mais antiga (só as fechadas, ou também rascunhos). */
export async function listAthleteAssessments(athleteId: string, opts: { onlyClosed?: boolean; onlyReleased?: boolean } = {}): Promise<FullAssessment[]> {
  let q = supabaseAdmin.from("assessments").select("*").eq("athlete_id", athleteId).order("number", { ascending: false });
  if (opts.onlyClosed) q = q.eq("status", "fechada");
  if (opts.onlyReleased) q = q.not("released_at", "is", null);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  const list = (data ?? []) as Assessment[];
  if (!list.length) return [];
  const parts = await loadParts(list.map((a) => a.id));
  return list.map((a) => assemble(a, parts));
}

/** Avaliações de vários atletas de uma vez (2 idas ao banco por bloco, em vez de 6 por atleta). Mais nova primeiro. */
export async function listAssessmentsForAthletes(athleteIds: string[], opts: { onlyClosed?: boolean } = {}): Promise<Map<string, FullAssessment[]>> {
  const out = new Map<string, FullAssessment[]>();
  // blocos de 100 para a lista de ids caber no endereço da consulta
  for (let i = 0; i < athleteIds.length; i += 100) {
    let q = supabaseAdmin.from("assessments").select("*").in("athlete_id", athleteIds.slice(i, i + 100)).order("number", { ascending: false });
    if (opts.onlyClosed) q = q.eq("status", "fechada");
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    const list = (data ?? []) as Assessment[];
    if (!list.length) continue;
    const parts = await loadParts(list.map((a) => a.id));
    for (const a of list) {
      const arr = out.get(a.athlete_id) ?? [];
      arr.push(assemble(a, parts));
      out.set(a.athlete_id, arr);
    }
  }
  return out;
}

/** Lista do painel: avaliações recentes com o nome do atleta. */
export async function listRecentAssessments(limit = 40) {
  const { data, error } = await supabaseAdmin
    .from("assessments")
    .select("id, athlete_id, number, kind, assessed_on, status, released_at, next_date, athletes(full_name)")
    .order("assessed_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as (Pick<Assessment, "id" | "athlete_id" | "number" | "kind" | "assessed_on" | "status" | "released_at" | "next_date"> & { athletes: { full_name: string } | null })[];
}

/** Reavaliações que vencem até `until` (agenda das próximas avaliações). */
export async function listUpcomingReassessments(until: string) {
  // pega todas para achar a mais recente de cada atleta; filtrar a data antes faria uma avaliação antiga
  // "vencer" mesmo quando já existe uma mais nova
  const { data, error } = await supabaseAdmin
    .from("assessments")
    .select("athlete_id, next_date, number, status, athletes(full_name, status)");
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as { athlete_id: string; next_date: string | null; number: number; status: string; athletes: { full_name: string; status: string } | null }[];
  const latest = new Map<string, (typeof rows)[number]>();
  for (const r of rows) if ((latest.get(r.athlete_id)?.number ?? 0) < r.number) latest.set(r.athlete_id, r);
  return [...latest.values()]
    // avaliação em andamento (rascunho) = já está sendo reavaliado
    .filter((r) => r.status === "fechada" && r.next_date && r.next_date <= until && r.athletes?.status === "ativo")
    .sort((x, y) => x.next_date!.localeCompare(y.next_date!))
    .map((r) => ({ athlete_id: r.athlete_id, next_date: r.next_date!, name: r.athletes!.full_name }));
}

/** Grava o que veio do modo quadra (substitui resultados, fundamentos e tática da avaliação). */
export async function saveAssessmentPayload(id: string, p: AssessmentPayload) {
  const now = new Date().toISOString();
  const { error: hErr } = await supabaseAdmin.from("assessments").update({ ...p.header, updated_at: now }).eq("id", id);
  if (hErr) throw new Error(hErr.message);

  const results = Object.entries(p.results).flatMap(([test_key, attempts]) =>
    attempts
      .filter((a) => a.value !== null || a.not_done_reason)
      .map((a) => ({ assessment_id: id, test_key, attempt: a.attempt, value: a.value, not_done_reason: a.value === null ? a.not_done_reason : null }))
  );
  const skills = Object.entries(p.skills)
    .filter(([, v]) => v && (v.scores.length || v.serve_type || v.technique || v.notes))
    .map(([skill, v]) => ({ assessment_id: id, skill, scores: v!.scores.slice(0, 10), serve_type: v!.serve_type, technique: v!.technique, notes: v!.notes }));
  const tactics = Object.entries(p.tactics).map(([criterion, score]) => ({ assessment_id: id, criterion, score }));

  for (const [table, rows] of [["assessment_results", results], ["assessment_skills", skills], ["assessment_tactics", tactics]] as const) {
    const { error: dErr } = await supabaseAdmin.from(table).delete().eq("assessment_id", id);
    if (dErr) throw new Error(dErr.message);
    if (rows.length) {
      const { error: iErr } = await supabaseAdmin.from(table).insert(rows as never);
      if (iErr) throw new Error(iErr.message);
    }
  }
}

export async function saveOpinion(id: string, o: Opinion, goals: Goal[], nextDate: string | null) {
  const { error } = await supabaseAdmin.from("assessment_opinions").upsert({ assessment_id: id, ...o, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
  // o "atingiu ou não" é conferido quando a próxima avaliação fecha: mantém para a mesma meta
  const { data: before } = await supabaseAdmin.from("assessment_goals").select("indicator, description, achieved, checked_at").eq("assessment_id", id);
  const keep = new Map((before ?? []).map((b) => [`${b.indicator}|${b.description}`, b]));
  const { error: dErr } = await supabaseAdmin.from("assessment_goals").delete().eq("assessment_id", id);
  if (dErr) throw new Error(dErr.message);
  const rows = goals.filter((g) => g.description.trim()).map((g) => ({ assessment_id: id, indicator: g.indicator || "livre", description: g.description, target: g.target,
    achieved: g.achieved ?? keep.get(`${g.indicator || "livre"}|${g.description}`)?.achieved ?? null,
    checked_at: keep.get(`${g.indicator || "livre"}|${g.description}`)?.checked_at ?? null }));
  if (rows.length) {
    const { error: iErr } = await supabaseAdmin.from("assessment_goals").insert(rows);
    if (iErr) throw new Error(iErr.message);
  }
  const { error: nErr } = await supabaseAdmin.from("assessments").update({ next_date: nextDate }).eq("id", id);
  if (nErr) throw new Error(nErr.message);
}

export async function setAssessmentStatus(id: string, values: { status?: "rascunho" | "fechada"; released_at?: string | null }) {
  const { error } = await supabaseAdmin.from("assessments").update({ ...values, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteAssessment(id: string) {
  // as fotos saem do armazenamento junto (o banco apaga as linhas em cascata, mas não os arquivos)
  const { data: photos } = await supabaseAdmin.from("assessment_photos").select("storage_path").eq("assessment_id", id);
  await removePhotos((photos ?? []).map((p) => p.storage_path as string));
  const { error } = await supabaseAdmin.from("assessments").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** Marca as metas da avaliação anterior como atingidas ou não, comparando com os indicadores de agora. */
export async function checkPreviousGoals(previous: FullAssessment, now: Indicators) {
  for (const g of previous.goals) {
    if (!g.id || g.target === null || !(g.indicator in now)) continue;
    const v = now[g.indicator];
    if (v == null) continue;
    const meta = TESTS.find((t) => t.key === g.indicator);
    const lowerBetter = meta ? !meta.higherIsBetter : g.indicator === "imc";
    const achieved = lowerBetter ? v <= g.target : v >= g.target;
    await supabaseAdmin.from("assessment_goals").update({ achieved, checked_at: new Date().toISOString() }).eq("id", g.id);
  }
}

/** Valores mais recentes (avaliação fechada) de cada atleta ativo, por indicador e sexo, para o percentil. */
export async function teamIndicatorValues(): Promise<{ athleteId: string; sexo: string | null; indicators: Indicators }[]> {
  const { data, error } = await supabaseAdmin
    .from("assessments")
    .select("id, athlete_id, number, athletes!inner(status)")
    .eq("status", "fechada")
    .eq("athletes.status", "ativo");
  if (error) throw new Error(error.message);
  const latest = new Map<string, { id: string; number: number }>();
  for (const a of (data ?? []) as { id: string; athlete_id: string; number: number }[]) {
    const cur = latest.get(a.athlete_id);
    if (!cur || a.number > cur.number) latest.set(a.athlete_id, { id: a.id, number: a.number });
  }
  if (!latest.size) return [];
  const ids = [...latest.values()].map((x) => x.id);
  const parts = await loadParts(ids);
  const sexes = await supabaseAdmin.from("anamnesis_responses").select("athlete_id, answers, submitted_at").eq("status", "enviada").order("submitted_at", { ascending: false });
  const sexOf = new Map<string, string>();
  for (const r of sexes.data ?? []) if (!sexOf.has(r.athlete_id)) sexOf.set(r.athlete_id, (r.answers as Record<string, string>)?.sexo ?? "");
  return [...latest.entries()].map(([athleteId, { id }]) => {
    const fake = { id } as Assessment;
    return { athleteId, sexo: sexOf.get(athleteId) || null, indicators: assemble(fake, parts).indicators };
  });
}

export { SKILLS };

// ---------- fotos ----------

export type AssessmentPhoto = { id: string; assessment_id: string; kind: PhotoKind; storage_path: string; created_at: string; url: string | null };

/** Fotos de várias avaliações, já com link temporário para mostrar. */
export async function listPhotos(assessmentIds: string[]): Promise<AssessmentPhoto[]> {
  if (!assessmentIds.length) return [];
  const { data, error } = await supabaseAdmin.from("assessment_photos").select("*").in("assessment_id", assessmentIds);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Omit<AssessmentPhoto, "url">[];
  const urls = await photoUrls(rows.map((r) => r.storage_path));
  return rows.map((r) => ({ ...r, url: urls.get(r.storage_path) ?? null }));
}

/** Grava a foto de um tipo (troca a anterior, se tinha, e apaga o arquivo velho). */
export async function savePhotoRow(assessmentId: string, kind: PhotoKind, storagePath: string, by: string) {
  const { data: old } = await supabaseAdmin.from("assessment_photos").select("storage_path").eq("assessment_id", assessmentId).eq("kind", kind).maybeSingle();
  const { error } = await supabaseAdmin
    .from("assessment_photos")
    .upsert({ assessment_id: assessmentId, kind, storage_path: storagePath, uploaded_by: by, created_at: new Date().toISOString() }, { onConflict: "assessment_id,kind" });
  if (error) throw new Error(error.message);
  if (old && old.storage_path !== storagePath) await removePhotos([old.storage_path as string]);
}

export async function deletePhotoRow(assessmentId: string, kind: PhotoKind) {
  const { data } = await supabaseAdmin.from("assessment_photos").select("storage_path").eq("assessment_id", assessmentId).eq("kind", kind).maybeSingle();
  if (!data) return;
  await removePhotos([data.storage_path as string]);
  const { error } = await supabaseAdmin.from("assessment_photos").delete().eq("assessment_id", assessmentId).eq("kind", kind);
  if (error) throw new Error(error.message);
}

/** Checklist do dia: o que falta registrar de cada atleta avaliado na data. */
export async function dayChecklist(date: string) {
  const { data, error } = await supabaseAdmin.from("assessments").select("*, athletes(full_name)").eq("assessed_on", date).order("created_at");
  if (error) throw new Error(error.message);
  const list = (data ?? []) as (Assessment & { athletes: { full_name: string } | null })[];
  if (!list.length) return [];
  const ids = list.map((a) => a.id);
  const parts = await loadParts(ids);
  const { data: photos } = await supabaseAdmin.from("assessment_photos").select("assessment_id, kind").in("assessment_id", ids);
  const required = TESTS.filter((t) => !t.optional);
  // bloqueio é opcional para iniciantes (especificação 6.4): não trava o "Completa"
  const requiredSkills = SKILLS.filter((s) => !("optionalForBeginners" in s && s.optionalForBeginners));
  return list.map((a) => {
    const full = assemble(a, parts);
    const testsDone = required.filter((t) => (full.payload.results[t.key] ?? []).length > 0).length;
    const skillsDone = requiredSkills.filter((s) => (full.payload.skills[s.key]?.scores.length ?? 0) >= 10).length;
    const posture = (photos ?? []).filter((p) => p.assessment_id === a.id && p.kind !== "regua").length;
    return {
      id: a.id,
      name: a.athletes?.full_name ?? "Atleta",
      status: a.status,
      photos: `${posture}/3`,
      skills: `${skillsDone}/${requiredSkills.length}`,
      tests: `${testsDone}/${required.length}`,
      tactics: `${Object.keys(full.payload.tactics).length}/8`,
      complete: posture >= 3 && skillsDone === requiredSkills.length && testsDone === required.length && Object.keys(full.payload.tactics).length === 8,
    };
  });
}

/** Situação da avaliação de cada atleta (a mais recente) e quantas fotos de postura ela tem, para as listas do painel. */
export async function assessmentStatusByAthlete(): Promise<Map<string, { number: number; status: string; next_date: string | null; photos: number }>> {
  const { data, error } = await supabaseAdmin.from("assessments").select("id, athlete_id, number, status, next_date");
  if (error) throw new Error(error.message);
  const latest = new Map<string, { id: string; number: number; status: string; next_date: string | null }>();
  for (const a of (data ?? []) as { id: string; athlete_id: string; number: number; status: string; next_date: string | null }[]) {
    if ((latest.get(a.athlete_id)?.number ?? 0) < a.number) latest.set(a.athlete_id, a);
  }
  const ids = [...latest.values()].map((x) => x.id);
  const count = new Map<string, number>();
  if (ids.length) {
    const { data: ph } = await supabaseAdmin.from("assessment_photos").select("assessment_id, kind").in("assessment_id", ids).neq("kind", "regua");
    for (const p of ph ?? []) count.set(p.assessment_id as string, (count.get(p.assessment_id as string) ?? 0) + 1);
  }
  return new Map([...latest.entries()].map(([athleteId, a]) => [athleteId, { number: a.number, status: a.status, next_date: a.next_date, photos: count.get(a.id) ?? 0 }]));
}
