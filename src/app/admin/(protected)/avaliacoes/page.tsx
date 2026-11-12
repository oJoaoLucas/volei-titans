import Link from "next/link";
import { CaretRight, ClipboardText, Plus, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { listAthletes } from "@/lib/data/athletes";
import { dayChecklist, listRecentAssessments, listUpcomingReassessments } from "@/lib/data/avaliacoes";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { EmptyState } from "@/components/brand/EmptyState";
import { Button } from "@/components/ui/button";
import { formatDate, todayInSaoPaulo } from "@/lib/utils/format";
import { startAssessmentAction } from "./actions";

export const metadata = { title: "Avaliação 360 | Titans Araras" };

function addDays(date: string, n: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export default async function AvaliacoesPage() {
  const today = todayInSaoPaulo();
  const [athletes, recent, upcoming, checklist] = await Promise.all([
    listAthletes({ status: "ativo" }),
    listRecentAssessments(),
    listUpcomingReassessments(addDays(today, 30)),
    dayChecklist(today),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Avaliação 360"
        description="Avaliação em quadra a cada 3 a 4 meses: medidas, testes, fundamentos (0 a 3 por bola), tática, parecer e metas. Feita no celular, funciona sem internet e sobe quando o sinal volta."
      />

      <div>
        <Button asChild variant="outline">
          <Link href="/admin/avaliacoes/turmas"><UsersThree className="size-5" weight="bold" /> Ver por turma</Link>
        </Button>
      </div>

      <Panel title="Nova avaliação">
        <form action={startAssessmentAction} className="flex flex-col gap-2 sm:flex-row">
          <select name="athlete_id" required defaultValue="" className="h-10 min-w-0 flex-1 rounded-field border border-input bg-card px-3 text-base">
            <option value="" disabled>Escolha o atleta</option>
            {athletes.map((a) => <option key={a.id} value={a.id}>{a.full_name}</option>)}
          </select>
          <Button type="submit" size="lg" className="h-10"><Plus className="size-5" weight="bold" /> Começar</Button>
        </form>
      </Panel>

      {checklist.length > 0 && (
        <Panel title="Checklist de hoje">
          <ul className="divide-y divide-border text-sm">
            {checklist.map((c) => (
              <li key={c.id}>
                <Link href={`/admin/avaliacoes/${c.id}`} className="flex flex-col gap-1 py-2 hover:bg-secondary/40">
                  <span className="flex items-center justify-between gap-2 font-bold">
                    {c.name}
                    <span className={cn("rounded-full px-2 py-0.5 text-xs", c.complete ? "bg-success/15 text-success" : "bg-gold/25 text-gold-text")}>
                      {c.complete ? "Completa" : "Falta registrar"}
                    </span>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Fotos {c.photos} · Testes {c.tests} · Fundamentos {c.skills} · Tática {c.tactics}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {upcoming.length > 0 && (
        <Panel title="Reavaliações nos próximos 30 dias">
          <ul className="divide-y divide-border text-sm">
            {upcoming.map((u) => (
              <li key={u.athlete_id} className="flex items-center justify-between gap-2 py-2">
                <span className="font-semibold">{u.name}</span>
                <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", u.next_date < today ? "bg-destructive/10 text-destructive" : "bg-secondary")}>
                  {u.next_date < today ? `Venceu ${formatDate(u.next_date)}` : formatDate(u.next_date)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="Recentes">
        {recent.length === 0 ? (
          <EmptyState icon={ClipboardText} title="Nenhuma avaliação ainda" description="Escolha um atleta acima e toque em Começar." />
        ) : (
          <ul className="divide-y divide-border">
            {recent.map((a) => (
              <li key={a.id}>
                <Link href={a.status === "fechada" ? `/admin/avaliacoes/${a.id}/resultado` : `/admin/avaliacoes/${a.id}`} className="flex items-center gap-3 py-3 hover:bg-secondary/40">
                  <div className="min-w-0 flex-1">
                    <p className="leading-tight font-bold">{a.athletes?.full_name ?? "Atleta"}</p>
                    <p className="text-xs text-muted-foreground">{a.number}ª avaliação · {formatDate(a.assessed_on)}</p>
                  </div>
                  <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold",
                    a.status === "rascunho" ? "bg-gold/25 text-gold-text" : a.released_at ? "bg-success/15 text-success" : "bg-secondary")}>
                    {a.status === "rascunho" ? "Em andamento" : a.released_at ? "Liberada" : "Fechada"}
                  </span>
                  <CaretRight className="size-5 shrink-0 text-muted-foreground" weight="bold" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
