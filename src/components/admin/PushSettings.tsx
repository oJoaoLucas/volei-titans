"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Bell, BellRinging, BellSlash } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import {
  removePushSubscriptionAction,
  savePushSubscriptionAction,
  sendTestPushAction,
} from "@/app/admin/(protected)/configuracoes/push-actions";

type State = "checking" | "unsupported" | "denied" | "off" | "on";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Liga ou desliga os avisos de inscrição neste aparelho (notificação push). */
export function PushSettings() {
  const [state, setState] = useState<State>("checking");
  const [isPending, startTransition] = useTransition();
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    async function check() {
      if (!publicKey || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setState("unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        setState("denied");
        return;
      }
      const registration = await navigator.serviceWorker.getRegistration("/sw.js");
      const subscription = await registration?.pushManager.getSubscription();
      setState(subscription && Notification.permission === "granted" ? "on" : "off");
    }
    check().catch(() => setState("unsupported"));
  }, [publicKey]);

  function enable() {
    startTransition(async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setState(permission === "denied" ? "denied" : "off");
          return;
        }
        const subscription =
          (await registration.pushManager.getSubscription()) ??
          (await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(publicKey!),
          }));
        const json = subscription.toJSON();
        const result = await savePushSubscriptionAction(
          { endpoint: subscription.endpoint, p256dh: json.keys?.p256dh ?? "", auth: json.keys?.auth ?? "" },
          navigator.userAgent
        );
        if (!result.ok) throw new Error(result.error);
        setState("on");
        toast.success("Avisos ligados neste aparelho!");
      } catch {
        toast.error("Não deu pra ligar os avisos agora.");
      }
    });
  }

  function disable() {
    startTransition(async () => {
      try {
        const registration = await navigator.serviceWorker.getRegistration("/sw.js");
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) {
          await removePushSubscriptionAction(subscription.endpoint);
          await subscription.unsubscribe();
        }
        setState("off");
        toast.success("Avisos desligados neste aparelho.");
      } catch {
        toast.error("Não deu pra desligar agora.");
      }
    });
  }

  function test() {
    startTransition(async () => {
      const result = await sendTestPushAction();
      if (result.sent > 0) toast.success("Aviso de teste enviado.");
      else toast.error("Nenhum aparelho recebeu. Desligue e ligue os avisos de novo.");
    });
  }

  return (
    <section>
      <h2 className="text-4xl">Avisos no celular</h2>
      <p className="mt-1 text-muted-foreground">
        Receba uma notificação neste aparelho quando chegar uma inscrição nova ou um pedido de aula experimental.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {state === "checking" && <p className="text-muted-foreground">Verificando...</p>}

        {state === "on" && (
          <>
            <p className="flex items-center gap-2 font-semibold text-success">
              <BellRinging className="size-6" weight="fill" /> Ligados neste aparelho
            </p>
            <Button variant="outline" size="sm" onClick={test} disabled={isPending}>
              Enviar teste
            </Button>
            <Button variant="ghost" size="sm" onClick={disable} disabled={isPending}>
              <BellSlash className="size-4" /> Desligar
            </Button>
          </>
        )}

        {state === "off" && (
          <Button onClick={enable} disabled={isPending}>
            <Bell className="size-5" weight="fill" /> {isPending ? "Ligando..." : "Ligar avisos neste aparelho"}
          </Button>
        )}

        {state === "denied" && (
          <p className="max-w-prose text-muted-foreground">
            As notificações estão bloqueadas neste navegador. Libere nas configurações do navegador (ícone de cadeado ao lado do
            endereço) e volte aqui.
          </p>
        )}

        {state === "unsupported" && (
          <p className="max-w-prose text-muted-foreground">
            Este navegador não permite avisos. No iPhone, abra o site no Safari, toque em Compartilhar, depois em &quot;Adicionar
            à Tela de Início&quot;, e ligue os avisos pelo ícone do app na tela inicial. No Android, use o Chrome.
          </p>
        )}
      </div>
    </section>
  );
}
