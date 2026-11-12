"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "cn";
import { CheckCircle, Prohibit, Note, MagnifyingGlass, PencilSimpleLine } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { saveAttendanceAction } from "@/app/admin/(protected)/chamada/[id]/actions";
import type { Athlete, AttendanceStatus } from "@/lib/types";

type Row = { status: AttendanceStatus; reason: string };

const OPTIONS: { value: AttendanceStatus; label: string; icon: typeof CheckCircle }[] = [
  { value: "presente", label: "Presente", icon: CheckCircle },
  { value: "faltou", label: "Faltou", icon: Prohibit },
  { value: "justificada", label: "Justificou", icon: Note },
];

const PLURAL: Record<AttendanceStatus, string> = { presente: "Presentes", faltou: "Faltas", justificada: "Justificadas" };

const ACTIVE_STYLE: Record<AttendanceStatus, string> = {
  presente: "border-success bg-success text-success-foreground",
  faltou: "border-destructive bg-destructive text-white",
  justificada: "border-gold bg-gold text-gold-foreground",
};

export function AttendanceForm({
  trainingId,
  athletes,
  photoUrls,
  initial,
  alreadySaved,
  closed,
}: {
  trainingId: string;
  athletes: Athlete[];
  photoUrls: (string | null)[];
  initial: Record<string, { status: AttendanceStatus; reason: string | null }>;
  /** já existe presença gravada para essa chamada */
  alreadySaved: boolean;
  /** chamada fechada (vale nos relatórios); se não, está em andamento */
  closed: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<Record<string, Row>>(() => {
    const map: Record<string, Row> = {};
    for (const athlete of athletes) {
      const existing = initial[athlete.id];
      map[athlete.id] = { status: existing?.status ?? "presente", reason: existing?.reason ?? "" };
    }
    return map;
  });

  // última versão gravada: serve para saber se há alterações ainda não salvas
  const [saved, setSaved] = useState<{ snapshot: string; done: boolean }>(() => ({
    snapshot: JSON.stringify(rows),
    done: alreadySaved,
  }));
  const [isClosed, setIsClosed] = useState(closed);
  const dirty = JSON.stringify(rows) !== saved.snapshot;

  // avisa antes de sair da página com alterações não salvas (fechar aba, recarregar ou tocar num link do painel)
  useEffect(() => {
    if (!dirty) return;
    const message = "Você tem alterações não salvas na chamada. Sair mesmo assim?";
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = message;
    };
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || e.defaultPrevented) return;
      if (link.origin === window.location.origin && link.pathname !== window.location.pathname && !window.confirm(message)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const counts = useMemo(() => {
    const c = { presente: 0, faltou: 0, justificada: 0 };
    for (const r of Object.values(rows)) c[r.status]++;
    return c;
  }, [rows]);

  function setStatus(athleteId: string, status: AttendanceStatus) {
    setRows((prev) => ({ ...prev, [athleteId]: { ...prev[athleteId], status } }));
  }

  function setReason(athleteId: string, reason: string) {
    setRows((prev) => ({ ...prev, [athleteId]: { ...prev[athleteId], reason } }));
  }

  function markAll(status: AttendanceStatus) {
    setRows((prev) => Object.fromEntries(Object.entries(prev).map(([id, r]) => [id, { ...r, status }])));
  }

  function handleSave(close = false) {
    const entries = athletes.map((a) => ({
      athlete_id: a.id,
      status: rows[a.id].status,
      reason: rows[a.id].status === "justificada" ? rows[a.id].reason || null : null,
    }));
    startTransition(async () => {
      try {
        await saveAttendanceAction(trainingId, entries, close);
        setSaved({ snapshot: JSON.stringify(rows), done: true });
        if (close) setIsClosed(true);
        toast.success(close ? "Chamada feita! Agora ela vale nos relatórios." : isClosed ? "Chamada salva!" : "Salva! Ela continua em andamento.");
        router.refresh();
      } catch {
        toast.error("Não deu pra salvar agora. Tente de novo.");
      }
    });
  }

  const visible = athletes
    .map((athlete, i) => ({ athlete, photoUrl: photoUrls[i] }))
    .filter(({ athlete }) => athlete.full_name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="flex flex-col gap-5">
      {/* resumo fixo no topo enquanto rola a lista */}
      <div className="sticky top-16 z-20 -mx-4 bg-background/95 px-4 pt-1 pb-2 backdrop-blur-sm min-[1000px]:top-0">
        <div className="grid grid-cols-3 gap-2 text-center">
          {OPTIONS.map((opt) => (
            <div key={opt.value} className="rounded-2xl bg-secondary py-2.5">
              <p className="font-heading text-xl leading-none">{counts[opt.value]}</p>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">{PLURAL[opt.value]}</p>
            </div>
          ))}
        </div>
        <p
          role="status"
          className={cn(
            "mt-2 flex items-center gap-1.5 text-sm font-semibold",
            dirty || (!isClosed && saved.done) ? "text-gold-text" : isClosed ? "text-success" : "text-muted-foreground"
          )}
        >
          {dirty ? (
            <>
              <PencilSimpleLine className="size-4" weight="fill" /> Alterações não salvas
            </>
          ) : isClosed ? (
            <>
              <CheckCircle className="size-4" weight="fill" /> Chamada feita e salva
            </>
          ) : saved.done ? (
            <>
              <PencilSimpleLine className="size-4" weight="fill" /> Em andamento: salva, mas falta tocar em &ldquo;Chamada feita&rdquo;
            </>
          ) : (
            <>Em andamento. Todos começam como presentes: marque quem faltou.</>
          )}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1">
          <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar atleta"
            className="h-10 w-full rounded-full border border-input bg-background pr-4 pl-11 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>
        <Button variant="outline" onClick={() => markAll("presente")}>
          <CheckCircle className="size-5 text-success" weight="fill" /> Todos presentes
        </Button>
      </div>

      <ul className="divide-y divide-border">
        {visible.map(({ athlete, photoUrl }) => {
          const row = rows[athlete.id];
          return (
            <li key={athlete.id} className="py-4">
              <div className="flex items-center gap-3">
                <AthleteAvatar name={athlete.full_name} photoUrl={photoUrl} />
                <p className="flex-1 text-base leading-tight font-bold">{athlete.full_name}</p>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = row.status === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatus(athlete.id, opt.value)}
                      aria-pressed={active}
                      className={cn(
                        "flex h-11 flex-col items-center justify-center gap-0.5 rounded-2xl border text-sm font-semibold transition-[transform,background-color,border-color,color] duration-150 ease-out active:scale-[0.97]",
                        active ? ACTIVE_STYLE[opt.value] : "border-input bg-background text-muted-foreground hover:bg-secondary"
                      )}
                    >
                      <Icon className="size-5" weight={active ? "fill" : "regular"} />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {row.status === "justificada" && (
                <Textarea
                  className="mt-3"
                  placeholder="Motivo (opcional)"
                  value={row.reason}
                  onChange={(e) => setReason(athlete.id, e.target.value)}
                />
              )}
            </li>
          );
        })}
        {visible.length === 0 && <li className="py-6 text-center text-muted-foreground">Ninguém com esse nome.</li>}
      </ul>

      {isClosed ? (
        <Button size="lg" onClick={() => handleSave()} disabled={isPending} className="sticky bottom-4 shadow-lg">
          {isPending ? "Salvando..." : dirty ? `Salvar alterações (${counts.presente} presentes)` : "Salvo. Toque para salvar de novo"}
        </Button>
      ) : (
        <div className="sticky bottom-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => handleSave()} disabled={isPending} className="h-11 min-w-0 px-2 text-[0.95rem] shadow-lg">
            {isPending ? "Salvando..." : "Continuar depois"}
          </Button>
          <Button variant="success" onClick={() => handleSave(true)} disabled={isPending} className="h-11 min-w-0 gap-1.5 px-2 text-[0.95rem] shadow-lg">
            {isPending ? (
              "Salvando..."
            ) : (
              <>
                <CheckCircle className="size-5 shrink-0" weight="fill" /> Chamada feita
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
