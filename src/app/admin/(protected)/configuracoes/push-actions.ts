"use server";

import { requireSession } from "@/lib/auth/session";
import { notifyAdmins, removePushSubscription, savePushSubscription } from "@/lib/push";

export async function savePushSubscriptionAction(input: { endpoint: string; p256dh: string; auth: string }, userAgent: string) {
  await requireSession();
  if (!/^https:\/\//.test(input.endpoint) || !input.p256dh || !input.auth) {
    return { ok: false as const, error: "Aparelho inválido." };
  }
  await savePushSubscription(input, userAgent.slice(0, 300) || null);
  return { ok: true as const };
}

export async function removePushSubscriptionAction(endpoint: string) {
  await requireSession();
  await removePushSubscription(endpoint);
}

export async function sendTestPushAction() {
  await requireSession();
  return notifyAdmins({
    title: "Titans Araras",
    body: "Teste: as notificações estão funcionando neste aparelho.",
    url: "/admin",
  });
}
