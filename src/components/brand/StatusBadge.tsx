import { cn } from "cn";
import type { AthleteStatus, AttendanceStatus, FeeStatus } from "@/lib/types";

type Tone = "success" | "danger" | "neutral" | "gold" | "info";

const TONE_CLASSES: Record<Tone, string> = {
  success: "bg-success/15 text-success border-success/30",
  danger: "bg-destructive/15 text-destructive border-destructive/30",
  neutral: "bg-muted text-muted-foreground border-border",
  gold: "bg-gold/20 text-gold-text border-gold/40",
  info: "bg-primary/10 text-primary border-primary/30",
};

function Badge({ tone, label }: { tone: Tone; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-pill border px-3 py-1 text-sm font-bold whitespace-nowrap",
        TONE_CLASSES[tone]
      )}
    >
      {label}
    </span>
  );
}

const ATHLETE_STATUS: Record<AthleteStatus, { label: string; tone: Tone }> = {
  pendente: { label: "Pendente", tone: "gold" },
  ativo: { label: "Ativo", tone: "success" },
  inativo: { label: "Inativo", tone: "neutral" },
  recusado: { label: "Recusado", tone: "danger" },
};

export function AthleteStatusBadge({ status }: { status: AthleteStatus }) {
  const cfg = ATHLETE_STATUS[status];
  return <Badge tone={cfg.tone} label={cfg.label} />;
}

const ATTENDANCE_STATUS: Record<AttendanceStatus, { label: string; tone: Tone }> = {
  presente: { label: "Presente", tone: "success" },
  faltou: { label: "Faltou", tone: "danger" },
  justificada: { label: "Justificada", tone: "gold" },
};

export function AttendanceStatusBadge({ status }: { status: AttendanceStatus }) {
  const cfg = ATTENDANCE_STATUS[status];
  return <Badge tone={cfg.tone} label={cfg.label} />;
}

export function FeeStatusBadge({ status, overdue }: { status: FeeStatus; overdue?: boolean }) {
  if (status === "pago") return <Badge tone="success" label="Pago" />;
  if (overdue) return <Badge tone="danger" label="Atrasado" />;
  return <Badge tone="gold" label="Pendente" />;
}
