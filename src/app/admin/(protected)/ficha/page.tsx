import Link from "next/link";
import { CaretDown, ChartPolar } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { listCategories } from "@/lib/data/categories";
import { listTeamLatest, TEAM_WINDOW_DAYS } from "@/lib/data/ficha";
import { getAthletePhotoUrls } from "@/lib/storage/photos";
import { FUNDAMENTOS } from "@/lib/ficha/fundamentos";
import { formatScore, groupAverage, rank, summarize } from "@/lib/ficha/calculo";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { TurmaFilter } from "@/components/admin/TurmaFilter";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { EmptyState } from "@/components/brand/EmptyState";
import { Button } from "@/components/ui/button";

const KEYS = [{ key: "geral", label: "Geral" }, ...FUNDAMENTOS.map((f) => ({ key: f.key, label: f.short }))];

export default async function FichaTimePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const query = await searchParams;
  const categoryId = typeof query.categoria === "string" ? query.categoria : null;
  const key = typeof query.fundamento === "string" && KEYS.some((k) => k.key === query.fundamento) ? query.fundamento : "geral";
  const keyLabel = key === "geral" ? "nota geral" : FUNDAMENTOS.find((f) => f.key === key)!.label;

  const [categories, entries] = await Promise.all([listCategories({ onlyActive: true }), listTeamLatest({ categoryId })]);
  const turmas = categories.filter((c) => !/comiss/i.test(c.name));

  const evaluated = entries
    .filter((e) => e.evaluation)
    .map((e) => ({ ...e, summary: summarize(e.evaluation!.scores) }));
  const notEvaluated = entries.filter((e) => !e.evaluation);
  const group = groupAverage(evaluated.map((e) => e.summary));
  const valueOf = (s: (typeof evaluated)[number]["summary"]) => (key === "geral" ? s.overall : s.fundamentos[key]);
  const ranking = rank(evaluated, (e) => valueOf(e.summary));
  const withoutScore = evaluated.filter((e) => valueOf(e.summary) === null);
  const average = group[key];
  const photoUrls = await getAthletePhotoUrls(ranking.map((r) => r.item.athlete.photo_path));

  const chipHref = (k: string) => {
    const p = new URLSearchParams();
    if (categoryId) p.set("categoria", categoryId);
    if (k !== "geral") p.set("fundamento", k);
    const qs = p.toString();
    return qs ? `?${qs}` : "/admin/ficha";
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Ficha técnica"
        description={`Ranking por fundamento e média do time. Vale a última avaliação de cada atleta ativo dos últimos ${TEAM_WINDOW_DAYS} dias.`}
        actions={<TurmaFilter categories={turmas} />}
      />

      {evaluated.length === 0 ? (
        <EmptyState
          icon={ChartPolar}
          title={entries.length === 0 ? "Nenhum atleta ativo nessa turma" : `Ninguém avaliado nos últimos ${TEAM_WINDOW_DAYS} dias`}
          description="As avaliações são feitas no perfil de cada atleta, na aba Ficha técnica."
          action={
            <Button variant="outline" asChild>
              <Link href="/admin/atletas">Ir para os atletas</Link>
            </Button>
          }
        />
      ) : (
        <>
          {/* cada botão já mostra a média do time naquele fundamento */}
          <nav aria-label="Escolher o fundamento" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {KEYS.map((k) => {
              const active = k.key === key;
              return (
                <Link
                  key={k.key}
                  href={chipHref(k.key)}
                  scroll={false}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "flex shrink-0 flex-col items-start rounded-2xl border px-4 py-2 transition-colors duration-150",
                    active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/40"
                  )}
                >
                  <span className={cn("text-sm font-semibold", active ? "text-primary-foreground/85" : "text-muted-foreground")}>{k.label}</span>
                  <span className="font-heading text-2xl leading-none tabular-nums">{formatScore(group[k.key].value)}</span>
                </Link>
              );
            })}
          </nav>

          <Panel
            title={key === "geral" ? "Ranking da nota geral" : `Ranking de ${keyLabel.toLowerCase()}`}
            action={
              <p className="text-sm text-muted-foreground">
                <span className="mr-1.5 inline-block h-3 w-0.5 translate-y-0.5 bg-gold-text" aria-hidden />
                média do time {formatScore(average.value)} ({average.count} {average.count === 1 ? "atleta" : "atletas"})
              </p>
            }
          >
            {ranking.length === 0 ? (
              <p className="text-muted-foreground">Ninguém tem nota em {keyLabel.toLowerCase()} ainda.</p>
            ) : (
              <ol className="divide-y divide-border">
                {ranking.map(({ item, value, place }, i) => (
                  <li key={item.athlete.id}>
                    <Link
                      href={`/admin/atletas/${item.athlete.id}/ficha`}
                      className="flex items-center gap-3 py-2.5 transition-colors duration-150 hover:bg-secondary/60 md:-mx-2 md:rounded-xl md:px-2"
                    >
                      <span className="w-7 text-right font-heading text-2xl leading-none text-muted-foreground tabular-nums">{place}</span>
                      <AthleteAvatar name={item.athlete.full_name} photoUrl={photoUrls[i]} className="size-10 text-sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{item.athlete.full_name}</span>
                        {/* barra de 0 a 10 com a marca da média do time */}
                        <span className="relative mt-1.5 block h-2 rounded-full bg-secondary" aria-hidden>
                          <span className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${value * 10}%` }} />
                          {average.value !== null && (
                            <span className="absolute -inset-y-1 w-0.5 bg-gold-text" style={{ left: `${average.value * 10}%` }} />
                          )}
                        </span>
                      </span>
                      <span className="w-12 text-right font-heading text-3xl leading-none tabular-nums">{formatScore(value)}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}

            {withoutScore.length > 0 && (
              <p className="mt-3 text-sm text-muted-foreground">
                Sem nota em {keyLabel.toLowerCase()} (não avaliado): {withoutScore.map((e) => e.athlete.full_name).join(", ")}.
              </p>
            )}
          </Panel>
        </>
      )}

      {notEvaluated.length > 0 && (
        // recolhido: no começo quase todo mundo está aqui, e a lista não pode empurrar o ranking
        <details className="group rounded-2xl border border-border bg-card p-4 md:p-5">
          <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
            <CaretDown className="size-4 transition-transform duration-200 ease-out group-open:rotate-180 motion-reduce:transition-none" weight="bold" />
            {notEvaluated.length} {notEvaluated.length === 1 ? "atleta ativo" : "atletas ativos"} sem avaliação nos últimos {TEAM_WINDOW_DAYS} dias
          </summary>
          <p className="mt-2 text-sm text-muted-foreground">Ficam fora do ranking e da média. Toque no nome para avaliar.</p>
          <ul className="mt-2 columns-1 gap-6 sm:columns-2 lg:columns-3">
            {notEvaluated.map(({ athlete }) => (
              <li key={athlete.id} className="break-inside-avoid">
                <Link href={`/admin/atletas/${athlete.id}/ficha/nova`} className="block py-1.5 font-semibold text-primary underline-offset-4 hover:underline">
                  {athlete.full_name}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
