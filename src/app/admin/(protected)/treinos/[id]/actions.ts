"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { saveAttendance } from "@/lib/data/trainings";
import { logAction } from "@/lib/data/audit";
import type { AttendanceStatus } from "@/lib/types";

export async function saveAttendanceAction(
  trainingId: string,
  entries: { athlete_id: string; status: AttendanceStatus; reason: string | null }[]
) {
  const session = await requireSession();
  await saveAttendance(trainingId, entries);
  await logAction({
    actorName: session.actorName,
    action: "salvar_chamada",
    entity: "trainings",
    entityId: trainingId,
  });
  revalidatePath(`/admin/treinos/${trainingId}`);
  revalidatePath("/admin/treinos/presenca");
  revalidatePath("/admin");
}
