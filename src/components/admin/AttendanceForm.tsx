"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { saveAttendanceAction } from "@/app/admin/(protected)/treinos/[id]/actions";
import type { Athlete, AttendanceStatus } from "@/lib/types";

type Row = { status: AttendanceStatus; reason: string };

const OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: "presente", label: "Presente" },
  { value: "faltou", label: "Faltou" },
  { value: "justificada", label: "Justificada" },
];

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
  const [rows, setRows] = useState<Record<string, Row>>(() => {
    const map: Record<string, Row> = {};
    for (const athlete of athletes) {
      const existing = initial[athlete.id];
      map[athlete.id] = { status: existing?.status ?? "presente", reason: existing?.reason ?? "" };
    }
    return map;
  });

  function setStatus(athleteId: string, status: AttendanceStatus) {
    setRows((prev) => ({ ...prev, [athleteId]: { ...prev[athleteId], status } }));
  }

  function setReason(athleteId: string, reason: string) {
    setRows((prev) => ({ ...prev, [athleteId]: { ...prev[athleteId], reason } }));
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        {athletes.map((athlete, i) => (
          <div key={athlete.id} className="rounded-card border border-border bg-card p-3">
            <div className="flex items-center gap-3">
              <AthleteAvatar name={athlete.full_name} photoUrl={photoUrls[i]} />
              <p className="flex-1 text-lg font-bold">{athlete.full_name}</p>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(athlete.id, opt.value)}
                  className={cn(
                    "h-12 rounded-field border text-sm font-bold transition-colors",
                    rows[athlete.id].status === opt.value
                      ? opt.value === "presente"
                        ? "border-success bg-success text-success-foreground"
                        : opt.value === "faltou"
                          ? "border-destructive bg-destructive text-white"
                          : "border-gold bg-gold text-gold-foreground"
                      : "border-input bg-background text-muted-foreground"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {rows[athlete.id].status === "justificada" && (
              <Textarea
                className="mt-3"
                placeholder="Motivo (opcional)"
                value={rows[athlete.id].reason}
                onChange={(e) => setReason(athlete.id, e.target.value)}
              />
            )}
          </div>
        ))}
      </div>

      <Button size="lg" onClick={handleSave} disabled={isPending} className="sticky bottom-20">
        {isPending ? "Salvando..." : "Salvar chamada"}
      </Button>
    </div>
  );
}
