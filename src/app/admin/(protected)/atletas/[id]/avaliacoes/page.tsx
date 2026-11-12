import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft, CaretRight, ClipboardText, Plus } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { getAthlete } from "@/lib/data/athletes";
import { listAthleteAssessments } from "@/lib/data/avaliacoes";
import { AthleteTabs } from "@/components/admin/AthleteTabs";
import { Panel } from "@/components/admin/Panel";
import { EmptyState } from "@/components/brand/EmptyState";
import { EvolutionCharts, SkillRadar } from "@/components/avaliacao/EvolutionCharts";
import { Button } from "@/components/ui/button";
import { formatDate, todayInSaoPaulo } from "@/lib/utils/format";
import { startAssessmentAction } from "../../../avaliacoes/actions";

export const metadata = { title: "Avaliações do atleta | Titans Araras" };

/** Histórico de todas as avaliações do atleta (especificação 11.2), com a evolução das fechadas. */
export default async function AvaliacoesDoAtletaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const voltar = typeof query.voltar === "string" && /^\/admin\/atletas(\?[^#]*)?$/.test(query.voltar) ? query.voltar : "/admin/atletas";
  const athlete = await getAthlete(id);
  if (!athlete) notFound();
  const all = await listAthleteAssessments(id);
  const closed = all.filter((a) => a.status === "fechada");
  const today = todayInSaoPaulo();
  const next = closed[0]?.next_date ?? null;
  const draft = all.find((a) => a.status === "rascunho");

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <Link href={voltar} className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Voltar para a lista
      </Link>
      <AthleteTabs athleteId={id} active="avaliacoes" voltar={voltar} />
      <div>
        <h1 className="text-2xl">{athlete.full_name}</h1>
        <p className="text-muted-foreground">
          {all.length === 0 ? "Ainda não foi avaliado." : `${closed.length} ${closed.length === 1 ? "avaliação fechada" : "avaliações fechadas"}`}
          {next ? ` · próxima ${next < today ? `venceu em ${formatDate(next)}` : `em ${formatDate(next)}`}` : ""}
        </p>
      </div>

      {draft ? (
        <Button asChild size="lg" className="h-10 self-start">
          <Link href={`/admin/avaliacoes/${draft.id}`}>Continuar a {draft.number}ª avaliação</Link>
        </Button>
      ) : (
        <form action={startAssessmentAction} className="self-start">
          <input type="hidden" name="athlete_id" value={id} />
          <Button type="submit" size="lg" className="h-10"><Plus className="size-5" weight="bold" /> Nova avaliação</Button>
        </form>
      )}

      <Panel title="Todas as avaliações">
        {all.length === 0 ? (
          <EmptyState icon={ClipboardText} title="Nenhuma avaliação" description="Toque em Nova avaliação para começar no modo quadra." />
        ) : (
          <ul className="divide-y divide-border">
            {all.map((a) => (
              <li key={a.id}>
                <Link href={a.status === "fechada" ? `/admin/avaliacoes/${a.id}/resultado` : `/admin/avaliacoes/${a.id}`}
                  className="flex items-center gap-3 py-3 hover:bg-secondary/40">
                  <div className="min-w-0 flex-1">
                    <p className="leading-tight font-bold">{a.number}ª avaliação · {formatDate(a.assessed_on)}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.kind === "inicial" ? "Linha de base" : "Reavaliação"}
                      {a.indicators.media_tecnica != null ? ` · técnica ${a.indicators.media_tecnica.toFixed(2).replace(".", ",")}` : ""}
                      {a.indicators.media_tatica != null ? ` · tática ${a.indicators.media_tatica.toFixed(2).replace(".", ",")}` : ""}
                    </p>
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

      {closed.length > 0 && (
        <Panel title="Evolução">
          <SkillRadar now={closed[0].indicators} previous={closed[1]?.indicators} />
          <div className="mt-3">
            <EvolutionCharts history={[...closed].reverse().map((h) => ({ label: `${h.number}ª`, indicators: h.indicators }))} />
          </div>
        </Panel>
      )}
    </div>
  );
}
