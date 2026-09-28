"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "cn";
import { CheckCircle, Prohibit, Note, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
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
}: {
  trainingId: string;
  athletes: Athlete[];
  photoUrls: (string | null)[];
  initial: Record<string, { status: AttendanceStatus; reason: string | null }>;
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

  function handleSave() {
    const entries = athletes.map((a) => ({
      athlete_id: a.id,
      status: rows[a.id].status,
      reason: rows[a.id].status === "justificada" ? rows[a.id].reason || null : null,
    }));
    startTransition(async () => {
      try {
        await saveAttendanceAction(trainingId, entries);
        toast.success("Chamada salva!");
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
      <div className="grid grid-cols-3 gap-2 text-center">
        {OPTIONS.map((opt) => (
          <div key={opt.value} className="rounded-2xl bg-secondary py-3">
            <p className="font-heading text-4xl leading-none">{counts[opt.value]}</p>
            <p className="mt-1 text-xs font-semibold text-muted-foreground">{opt.label === "Justificou" ? "Justificadas" : `${opt.label}s`}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-52 flex-1">
          <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar atleta"
            className="h-12 w-full rounded-full border border-input bg-background pr-4 pl-11 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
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
                <p className="flex-1 text-lg leading-tight font-bold">{athlete.full_name}</p>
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
                        "flex h-14 flex-col items-center justify-center gap-0.5 rounded-2xl border text-sm font-semibold transition-colors active:scale-[0.97]",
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

      <Button size="lg" onClick={handleSave} disabled={isPending} className="sticky bottom-4 shadow-lg">
        {isPending ? "Salvando..." : `Salvar chamada (${counts.presente} presentes)`}
      </Button>
    </div>
  );
}
