import Link from "next/link";
import { CaretRight, DownloadSimple, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { listCategories } from "@/lib/data/categories";
import { loadTurmaOverview } from "@/lib/data/avaliacoes-turma";
import { fmt, indicatorMeta } from "@/lib/avaliacao/protocolo";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { EmptyState } from "@/components/brand/EmptyState";
import { Button } from "@/components/ui/button";
import { formatDate, todayInSaoPaulo } from "@/lib/utils/format";

export const metadata = { title: "Avaliação por turma | Titans Araras" };

export default async function AvaliacaoTurmaPage({ searchParams }: { searchParams: Promise<{ turma?: string }> }) {
  const { turma } = await searchParams;
  const categories = await listCategories({ onlyActive: true });
  const selected = categories.find((c) => c.id === turma) ?? categories[0];
  const today = todayInSaoPaulo();
  const overview = selected ? await loadTurmaOverview(selected.id, today) : null;

  const ranking = (overview?.athletes ?? [])
    .filter((a) => a.previous && a.improved - a.worsened > 0)
    .sort((a, b) => b.improved - b.worsened - (a.improved - a.worsened) || b.improved - a.improved)
    .slice(0, 5);

  const attention = (overview?.athletes ?? [])
    .map((a) => {
      const reasons: string[] = [];
      if (!a.latest) reasons.push("Sem nenhuma avaliação");
      if (a.worsened >= 2) reasons.push(`Piorou em ${a.worsened} indicadores`);
      if (a.overdue && a.latest?.next_date) reasons.push(`Reavaliação venceu em ${formatDate(a.latest.next_date)}`);
      return { a, reasons };
    })
    .filter((x) => x.reasons.length > 0);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Avaliação por turma"
        description="Como a turma está, quem evoluiu e quem precisa de atenção, usando a última avaliação fechada de cada atleta."
        actions={
          selected && (
            <Button asChild variant="outline">
              <a href={`/admin/avaliacoes/turmas/planilha?turma=${selected.id}`}>
                <DownloadSimple className="size-5" weight="bold" /> Baixar planilha
              </a>
            </Button>
          )
        }
      />

      <form method="get" className="flex flex-col gap-2 sm:flex-row">
        <select name="turma" defaultValue={selected?.id ?? ""} aria-label="Turma" className="h-10 min-w-0 flex-1 rounded-field border border-input bg-card px-3 text-base">
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <Button type="submit" size="lg" className="h-10">Ver</Button>
      </form>

      {!overview || overview.athletes.length === 0 ? (
        <Panel>
          <EmptyState icon={UsersThree} title="Nenhum atleta ativo nesta turma" description="Escolha outra turma acima." />
        </Panel>
      ) : overview.athletes.every((a) => !a.latest) ? (
        <Panel>
          <EmptyState icon={UsersThree} title="Ninguém desta turma foi avaliado ainda"
            description={`${overview.athletes.length} ${overview.athletes.length === 1 ? "atleta ativo" : "atletas ativos"}. Quando as avaliações forem fechadas, as médias e a evolução aparecem aqui.`} />
        </Panel>
      ) : (
        <>
          <Panel title="Média da turma">
            <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
              {overview.averages.map((m) => (
                <li key={m.key} className="flex items-center justify-between gap-3 border-b border-border py-2 text-sm last:border-b-0">
                  <span className="min-w-0">
                    <span className="font-semibold">{indicatorMeta(m.key).name}</span>
                    <span className="block text-xs text-muted-foreground">{m.count} {m.count === 1 ? "atleta" : "atletas"} na média</span>
                  </span>
                  <span className="shrink-0 text-base font-bold">{fmt(m.key, m.value)}</span>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Quem mais evoluiu">
            {ranking.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ainda não há atletas com duas avaliações e evolução na turma.</p>
            ) : (
              <ol className="divide-y divide-border">
                {ranking.map((r, i) => (
                  <li key={r.id}>
                    <Link href={`/admin/avaliacoes/${r.latest!.id}/resultado`} className="flex items-center gap-3 py-3 hover:bg-secondary/40">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-success/15 text-sm font-bold text-success">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="leading-tight font-bold">{r.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Melhorou em {r.improved}{r.worsened > 0 ? `, piorou em ${r.worsened}` : ""}
                          {r.highlights.length > 0 && ` · ${r.highlights.join(", ")}`}
                        </p>
                      </div>
                      <CaretRight className="size-5 shrink-0 text-muted-foreground" weight="bold" />
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <Panel title="Precisa de atenção">
            {attention.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum atleta pede atenção agora.</p>
            ) : (
              <ul className="divide-y divide-border">
                {attention.map(({ a, reasons }) => {
                  const href = a.latest ? `/admin/avaliacoes/${a.latest.id}/resultado` : "/admin/avaliacoes";
                  return (
                    <li key={a.id}>
                      <Link href={href} className="flex items-center gap-3 py-3 hover:bg-secondary/40">
                        <div className="min-w-0 flex-1">
                          <p className="leading-tight font-bold">{a.name}</p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {reasons.map((r) => (
                              <span key={r} className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-bold text-destructive">{r}</span>
                            ))}
                          </div>
                        </div>
                        <CaretRight className="size-5 shrink-0 text-muted-foreground" weight="bold" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title={`Todos os atletas (${overview.athletes.length})`}>
            <ul className="divide-y divide-border">
              {overview.athletes.map((a) => {
                const row = (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="leading-tight font-bold">{a.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.latest ? `${a.latest.number}ª avaliação · ${formatDate(a.latest.assessed_on)}` : "Sem avaliação fechada"}
                      </p>
                    </div>
                    {a.latest && (
                      <div className="shrink-0 text-right text-xs text-muted-foreground">
                        <p>Técnica <span className="font-bold text-foreground">{fmt("media_tecnica", a.latest.indicators.media_tecnica)}</span></p>
                        <p>Tática <span className="font-bold text-foreground">{fmt("media_tatica", a.latest.indicators.media_tatica)}</span></p>
                      </div>
                    )}
                    {a.latest && <CaretRight className="size-5 shrink-0 text-muted-foreground" weight="bold" />}
                  </>
                );
                return (
                  <li key={a.id}>
                    {a.latest ? (
                      <Link href={`/admin/avaliacoes/${a.latest.id}/resultado`} className={cn("flex items-center gap-3 py-3 hover:bg-secondary/40")}>{row}</Link>
                    ) : (
                      <div className="flex items-center gap-3 py-3">{row}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Panel>
        </>
      )}
    </div>
  );
}
