import "server-only";
import webpush from "web-push";
import { supabaseAdmin } from "@/lib/supabase/admin";

let configured = false;

/** Configura as chaves VAPID uma vez; sem elas as notificações ficam desligadas (não quebra nada). */
function configure(): boolean {
  if (configured) return true;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "https://volei-titans.vercel.app", publicKey, privateKey);
  configured = true;
  return true;
}

export async function savePushSubscription(sub: { endpoint: string; p256dh: string; auth: string }, userAgent: string | null) {
  const { error } = await supabaseAdmin
    .from("push_subscriptions")
    .upsert({ endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth, user_agent: userAgent }, { onConflict: "endpoint" });
  if (error) throw new Error(error.message);
}

export async function removePushSubscription(endpoint: string) {
  const { error } = await supabaseAdmin.from("push_subscriptions").delete().eq("endpoint", endpoint);
  if (error) throw new Error(error.message);
}

export async function countPushSubscriptions(): Promise<number> {
  const { count, error } = await supabaseAdmin.from("push_subscriptions").select("id", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  return count ?? 0;
}

/**
 * Avisa todos os aparelhos da comissão. Nunca lança erro: uma falha de notificação não pode
 * atrapalhar quem está se inscrevendo. Aparelhos que não existem mais são removidos.
 */
export async function notifyAdmins(payload: { title: string; body: string; url?: string }): Promise<{ sent: number; removed: number }> {
  try {
    if (!configure()) return { sent: 0, removed: 0 };
    const { data, error } = await supabaseAdmin.from("push_subscriptions").select("endpoint, p256dh, auth");
    if (error || !data?.length) return { sent: 0, removed: 0 };

    let sent = 0;
    let removed = 0;
    await Promise.all(
      data.map(async (sub) => {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            JSON.stringify(payload),
            { TTL: 60 * 60 * 24 }
          );
          sent++;
        } catch (err) {
          const status = (err as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) {
            await supabaseAdmin.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
            removed++;
          } else {
            console.error("[push] falha ao notificar:", status ?? (err as Error).message);
          }
        }
      })
    );
    return { sent, removed };
  } catch (err) {
    console.error("[push] erro inesperado:", (err as Error).message);
    return { sent: 0, removed: 0 };
  }
}
