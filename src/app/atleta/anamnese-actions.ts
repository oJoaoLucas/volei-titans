"use server";

import { revalidatePath } from "next/cache";
import { requireAthleteSession } from "@/lib/auth/athlete-session";
import { logAction } from "@/lib/data/audit";
import { saveDraft, submitAnamnese, type AnamneseKind } from "@/lib/data/anamnese";
import { checkSection, sectionsFor, type Answers } from "@/lib/anamnese/form";

/** Guarda só as chaves que são perguntas da anamnese (nada além disso vai para o banco). */
const KNOWN = new Set(sectionsFor("completa").flatMap((s) => s.fields.map((f) => f.key)));
function clean(answers: Answers): Answers {
  return Object.fromEntries(Object.entries(answers).filter(([k]) => KNOWN.has(k)));
}

export async function saveAnamneseDraftAction(answers: Answers, kind: AnamneseKind): Promise<{ ok: boolean }> {
  const { athlete, mustChange } = await requireAthleteSession();
  if (mustChange) return { ok: false };
  const json = JSON.stringify(answers);
  if (json.length > 60_000) return { ok: false };
  await saveDraft(athlete.id, clean(answers), kind);
  return { ok: true };
}

export async function submitAnamneseAction(answers: Answers, kind: AnamneseKind): Promise<{ ok: boolean; error?: string; step?: number }> {
  const { athlete, mustChange } = await requireAthleteSession();
  if (mustChange) return { ok: false, error: "Crie sua senha antes." };
  if (JSON.stringify(answers).length > 60_000) return { ok: false, error: "Respostas grandes demais." };
  const sections = sectionsFor(kind);
  for (let i = 0; i < sections.length; i++) {
    const problem = checkSection(sections[i], answers);
    if (problem) return { ok: false, error: problem, step: i };
  }
  await submitAnamnese(athlete.id, clean(answers), kind);
  await logAction({ actorName: `atleta: ${athlete.full_name.split(" ")[0]}`, action: "atleta_enviou_anamnese", entity: "athletes", entityId: athlete.id });
  revalidatePath("/atleta");
  revalidatePath(`/admin/atletas/${athlete.id}/anamnese`);
  revalidatePath("/admin/saude");
  return { ok: true };
}
