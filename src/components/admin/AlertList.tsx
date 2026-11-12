import { Info, Warning, WarningOctagon } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import type { Alert } from "@/lib/anamnese/form";

const STYLE = {
  vermelho: { box: "bg-destructive/10 text-destructive", icon: WarningOctagon },
  amarelo: { box: "bg-gold/20 text-gold-text", icon: Warning },
  info: { box: "bg-primary/10 text-primary", icon: Info },
} as const;

/** Sinais de alerta da anamnese e da triagem, do mais grave ao mais leve. */
export function AlertList({ alerts }: { alerts: Alert[] }) {
  if (alerts.length === 0) return <p className="text-sm text-muted-foreground">Nenhum sinal de alerta.</p>;
  const order = { vermelho: 0, amarelo: 1, info: 2 };
  return (
    <ul className="flex flex-col gap-1.5">
      {[...alerts].sort((a, b) => order[a.level] - order[b.level]).map((a, i) => {
        const s = STYLE[a.level];
        const Icon = s.icon;
        return (
          <li key={i} className={cn("flex items-start gap-2 rounded-xl px-3 py-2 text-sm font-semibold", s.box)}>
            <Icon className="mt-0.5 size-4 shrink-0" weight="fill" /> {a.text}
          </li>
        );
      })}
    </ul>
  );
}
