import Link from "next/link";
import { CaretRight, FirstAid } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { listAthletes } from "@/lib/data/athletes";
import { listCategories } from "@/lib/data/categories";
import { listLatestScreenings } from "@/lib/data/ficha-completa";
import { listDraftAthleteIds, listLatestSubmitted } from "@/lib/data/anamnese";
import { computeAlerts } from "@/lib/anamnese/form";
import { assessmentStatusByAthlete } from "@/lib/data/avaliacoes";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { TurmaFilter } from "@/components/admin/TurmaFilter";
import { EmptyState } from "@/components/brand/EmptyState";
import { categoryNames, todayInSaoPaulo } from "@/lib/utils/format";

export const metadata = { title: "Situação dos atletas | Titans Araras" };

function Badge({ tone, children }: { tone: "ok" | "aviso" | "ruim" | "neutro"; children: React.ReactNode }) {
  const cls = { ok: "bg-success/15 text-success", aviso: "bg-gold/25 text-gold-text", ruim: "bg-destructive/10 text-destructive", neutro: "bg-secondary text-secondary-foreground" }[tone];
  return <span className={cn("inline-block rounded-full px-2 py-0.5 text-xs font-bold", cls)}>{children}</span>;
}

/** Pendências e alertas de todos os atletas ativos: ficha, atestado, anamnese e sinais da anamnese. */
export default async function SaudeListPage({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const params = await searchParams;
  const categoryId = typeof params.categoria === "string" && params.categoria ? params.categoria : null;
  const today = todayInSaoPaulo();
  const [athletes, categories, screenings, anamneses, drafts, evals] = await Promise.all([
    listAthletes({ status: "ativo", categoryId }),
    listCategories({ onlyActive: true }),
    listLatestScreenings(),
    listLatestSubmitted(),
    listDraftAthleteIds(),
    assessmentStatusByAthlete(),
  ]);

  const rows = athletes.map((a) => {
    const s = screenings.get(a.id);
    const screening = s ? { ...s, valid: s.valid_until >= today } : null;
    const an = anamneses.get(a.id) ?? null;
    // "ficha em falta" já aparece no selo da ficha: não conta como alerta aqui, senão quase todos teriam 1
    const alerts = computeAlerts(an?.answers ?? null, screening).filter((x) => !x.text.startsWith("Ficha e triagem"));
    const red = alerts.filter((x) => x.level === "vermelho").length;
    const yellow = alerts.filter((x) => x.level === "amarelo").length;
    return { a, screening, an, red, yellow, draft: drafts.has(a.id), ev: evals.get(a.id) ?? null };
  });
  // quem precisa de atenção primeiro
  rows.sort((x, y) => y.red - x.red || y.yellow - x.yellow || x.a.full_name.localeCompare(y.a.full_name));

  const semFicha = rows.filter((r) => !r.screening || !r.screening.valid).length;
  const semAnamnese = rows.filter((r) => !r.an).length;
  const naoRevisadas = rows.filter((r) => r.an && !r.an.reviewed_at).length;
  const semAvaliacao = rows.filter((r) => !r.ev).length;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Situação dos atletas"
        description="Ficha, atestado, anamnese, avaliação, fotos e sinais de alerta de cada atleta ativo. Quem precisa de atenção aparece primeiro."
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-semibold text-muted-foreground">
          {semFicha} sem ficha em dia · {semAnamnese} sem anamnese · {naoRevisadas} para revisar · {semAvaliacao} sem avaliação
        </p>
        <TurmaFilter categories={categories} />
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={FirstAid} title="Nenhum atleta ativo" description="Escolha outra turma." />
      ) : (
        <Panel>
          <ul className="divide-y divide-border">
            {rows.map(({ a, screening, an, red, yellow, draft, ev }) => (
              <li key={a.id}>
                <Link href={`/admin/atletas/${a.id}/anamnese`} className="flex items-center gap-3 py-3 hover:bg-secondary/40">
                  <div className="min-w-0 flex-1">
                    <p className="leading-tight font-bold">{a.full_name}</p>
                    <p className="text-xs text-muted-foreground">{categoryNames(a.categories)}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {!screening ? <Badge tone="neutro">Sem ficha</Badge> : !screening.valid ? <Badge tone="ruim">Ficha vencida</Badge>
                        : screening.certificate_status === "pendente" ? <Badge tone="ruim">Atestado pendente</Badge> : <Badge tone="ok">Ficha em dia</Badge>}
                      {an ? (an.reviewed_at ? <Badge tone="ok">Anamnese revisada</Badge> : <Badge tone="aviso">Anamnese para revisar</Badge>)
                        : draft ? <Badge tone="neutro">Anamnese começada</Badge> : <Badge tone="neutro">Sem anamnese</Badge>}
                      {!ev ? <Badge tone="neutro">Sem avaliação</Badge>
                        : ev.status === "rascunho" ? <Badge tone="aviso">Avaliação em andamento</Badge>
                        : ev.next_date && ev.next_date < today ? <Badge tone="ruim">Reavaliação vencida</Badge>
                        : <Badge tone="ok">{ev.number}ª avaliação</Badge>}
                      {ev && <Badge tone={ev.photos >= 3 ? "ok" : "aviso"}>Fotos {ev.photos}/3</Badge>}
                      {red > 0 && <Badge tone="ruim">{red} {red === 1 ? "alerta vermelho" : "alertas vermelhos"}</Badge>}
                      {yellow > 0 && <Badge tone="aviso">{yellow} {yellow === 1 ? "alerta" : "alertas"}</Badge>}
                    </div>
                  </div>
                  <CaretRight className="size-5 shrink-0 text-muted-foreground" weight="bold" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
