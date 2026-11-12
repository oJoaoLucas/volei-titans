"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createClient, type RealtimeChannel } from "@supabase/supabase-js";
import { LockSimple, LockSimpleOpen, Warning } from "@phosphor-icons/react/dist/ssr";
import { lockState, type Presence } from "@/lib/edit-lock";
import { Button } from "@/components/ui/button";
import { cn } from "cn";

type State = "verificando" | "dono" | "de_outro" | "livre" | "sem_trava";

/** false quando outro aparelho está com a edição: quem salva sozinho (modo quadra) não pode gravar. Fora da trava: true. */
const CanEditContext = createContext(true);
export const useCanEdit = () => useContext(CanEditContext);

/**
 * Trava de edição por presença em tempo real (Supabase Realtime), sem tabela no banco:
 * - a primeira janela que abre vira a dona; as outras abrem só para ler;
 * - "Destravar e assumir" tira de quem estava; a janela antiga vira só leitura na hora;
 * - janela fechada ou internet caída libera sozinha; sem tempo real, não trava ninguém.
 */
function useEditLock(lockKey: string, who: string) {
  // id desta janela (gerado uma vez só)
  const [sessionId] = useState(() => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()).slice(2)));
  const channel = useRef<RealtimeChannel | null>(null);
  const mine = useRef<Presence | null>(null);
  const wasOwner = useRef(false);
  const [state, setState] = useState<State>("verificando");
  const [owner, setOwner] = useState<Presence | null>(null);
  const [lost, setLost] = useState(false);

  const announce = useCallback(async (tookOver: boolean) => {
    const device = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "no celular" : "no computador";
    const p: Presence = { session: sessionId, who, device, since: Date.now(), tookOver };
    mine.current = p;
    await channel.current?.track(p);
  }, [who, sessionId]);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sem configuração não há trava
      setState("sem_trava");
      return;
    }
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    let alive = true;
    let decided = false;
    const ch = supabase.channel(`titans-trava:${lockKey}`, { config: { presence: { key: sessionId } } });
    channel.current = ch;

    // tempo real fora do ar: não trava ninguém
    const timeout = setTimeout(() => {
      if (alive && !decided) setState("sem_trava");
    }, 5000);

    const onSync = () => {
      if (!alive) return;
      const all = Object.values(ch.presenceState()).flat() as unknown as Presence[];
      const r = lockState(all, sessionId);
      if (!decided) {
        decided = true;
        clearTimeout(timeout);
        if (r.state === "livre") {
          // ninguém editando: fico com ele (duas janelas juntas se acertam pela regra do mais antigo)
          void announce(false);
          setState("dono");
          wasOwner.current = true;
          return;
        }
      }
      if (!mine.current) {
        setState(r.state === "livre" ? "livre" : "de_outro");
        setOwner(r.owner);
        return;
      }
      if (r.state === "dono") {
        setState("dono");
        setOwner(null);
        wasOwner.current = true;
      } else if (r.state === "de_outro") {
        if (wasOwner.current) setLost(true);
        wasOwner.current = false;
        mine.current = null;
        void ch.untrack();
        setState("de_outro");
        setOwner(r.owner);
      }
    };

    ch.on("presence", { event: "sync" }, onSync).subscribe((s) => {
      if ((s === "CHANNEL_ERROR" || s === "TIMED_OUT") && alive && !decided) setState("sem_trava");
    });

    return () => {
      alive = false;
      clearTimeout(timeout);
      channel.current = null;
      void ch.untrack();
      void supabase.removeChannel(ch);
    };
  }, [lockKey, announce, sessionId]);

  const takeOver = useCallback(async () => {
    setLost(false);
    await announce(true);
    wasOwner.current = true;
    setState("dono");
    setOwner(null);
  }, [announce]);

  const editHere = useCallback(async () => {
    setLost(false);
    await announce(false);
  }, [announce]);

  return { state, owner, lost, takeOver, editHere };
}

const hour = (ms: number) => new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

/**
 * Envolve uma tela de edição: se outro aparelho já estiver editando o mesmo atleta, esta fica só
 * para leitura (nada responde ao toque) até destravar.
 */
export function EditLockGate({ lockKey, who, what = "este atleta", children }: { lockKey: string; who: string; what?: string; children: ReactNode }) {
  const lock = useEditLock(lockKey, who);
  const blocked = lock.state === "de_outro" || lock.state === "livre";

  return (
    <div className="flex flex-col gap-3">
      {lock.lost && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm">
          <Warning className="mt-0.5 size-5 shrink-0 text-destructive" weight="bold" />
          <p>Outro aparelho assumiu {what}. O que você ainda não tinha salvo aqui não foi gravado.</p>
        </div>
      )}
      {lock.state === "de_outro" && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border border-gold/60 bg-gold/10 px-3.5 py-2.5 text-sm">
          <LockSimple className="size-5 shrink-0 text-gold-text" weight="bold" />
          <p className="min-w-0 flex-1">
            <strong>{lock.owner?.who ?? "Outra pessoa"}</strong> está com {what} aberto {lock.owner?.device ?? "em outro aparelho"}
            {lock.owner ? ` desde as ${hour(lock.owner.since)}` : ""}. Aqui fica só para ler.
          </p>
          <Button type="button" size="sm" variant="outline" onClick={() => void lock.takeOver()}>
            <LockSimpleOpen className="size-4" weight="bold" /> Destravar e assumir
          </Button>
        </div>
      )}
      {lock.state === "livre" && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl border border-success/40 bg-success/10 px-3.5 py-2.5 text-sm">
          <LockSimpleOpen className="size-5 shrink-0 text-success" weight="bold" />
          <p className="min-w-0 flex-1">O outro aparelho saiu. {what[0].toUpperCase() + what.slice(1)} ficou livre.</p>
          <Button type="button" size="sm" onClick={() => void lock.editHere()}>Editar aqui</Button>
        </div>
      )}
      {/* inert: nem toque nem teclado chegam nos campos enquanto estiver com outro aparelho */}
      <div inert={blocked} className={cn("flex flex-col gap-4", blocked && "select-none opacity-60")}>
        <CanEditContext.Provider value={!blocked}>{children}</CanEditContext.Provider>
      </div>
    </div>
  );
}
