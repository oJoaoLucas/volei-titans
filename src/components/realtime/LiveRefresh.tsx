"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { toast } from "sonner";

type Change = { table: string; op: string; status?: string };

/**
 * Escuta os avisos do banco (Supabase Realtime, canal broadcast) e atualiza a tela sozinha.
 * O aviso não carrega dados pessoais, só qual tabela mudou; os dados em si continuam vindo
 * do servidor no `router.refresh()`. Não renderiza nada.
 */
export function LiveRefresh({
  topic,
  announceSignups = false,
}: {
  topic: "admin-changes" | "public-changes";
  /** mostra um aviso quando chega inscrição ou pedido de aula experimental (só no painel) */
  announceSignups?: boolean;
}) {
  const router = useRouter();

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;

    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    let timer: ReturnType<typeof setTimeout> | undefined;

    // várias mudanças seguidas (ex.: gerar 30 mensalidades) viram uma atualização só
    const refreshSoon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 500);
    };

    const channel = supabase
      .channel(topic)
      .on("broadcast", { event: "change" }, ({ payload }) => {
        const change = payload as Change;
        if (announceSignups && change.table === "athletes" && change.op === "INSERT" && change.status === "pendente") {
          toast("Nova inscrição recebida!", {
            action: { label: "Ver", onClick: () => router.push("/admin/inscricoes") },
          });
        }
        if (announceSignups && change.table === "trial_requests" && change.op === "INSERT") {
          toast("Nova aula experimental pedida!", {
            action: { label: "Ver", onClick: () => router.push("/admin/experimentais") },
          });
        }
        if (announceSignups && change.table === "team_notices" && change.op === "INSERT") {
          // quem acabou de criar o item já viu a confirmação; o aviso é para o resto da equipe
          let own = false;
          try {
            own = Date.now() - Number(sessionStorage.getItem("titans:own-notice") ?? 0) < 8000;
          } catch {
            // sem sessionStorage (janela privada): só mostra o aviso mesmo
          }
          if (!own) {
            toast("Novo item no quadro da equipe!", {
              action: { label: "Ver", onClick: () => router.push("/admin") },
            });
          }
        }
        refreshSoon();
      })
      // se a conexão caiu (celular bloqueado, wifi) e voltou, confere o que perdeu
      .subscribe((status, err) => {
        if (status === "SUBSCRIBED") refreshSoon();
        if (err) console.warn("Realtime:", err.message);
      });

    const onVisible = () => {
      if (document.visibilityState === "visible") refreshSoon();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [topic, announceSignups, router]);

  return null;
}
