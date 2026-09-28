"use server";

import { redirect } from "next/navigation";
import { destroySession, getSession } from "@/lib/auth/session";
import { logAction } from "@/lib/data/audit";

export async function logoutAction() {
  const session = await getSession();
  if (session) {
    await logAction({ actorName: session.actorName, action: "logout", entity: "sessao" });
  }
  await destroySession();
  redirect("/admin/entrar");
}
