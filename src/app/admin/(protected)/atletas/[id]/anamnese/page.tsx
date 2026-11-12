import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft, CheckCircle, ClipboardText } from "@phosphor-icons/react/dist/ssr";
import { getAthlete } from "@/lib/data/athletes";
import { getDraft, listSubmitted } from "@/lib/data/anamnese";
import { getFichaStatus } from "@/lib/data/ficha-completa";
import { AlertList } from "@/components/admin/AlertList";
import { Panel } from "@/components/admin/Panel";
import { EmptyState } from "@/components/brand/EmptyState";
import { AthleteTabs } from "@/components/admin/AthleteTabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  INJURY_TYPES, PAIN_REGIONS, PAIN_SIDES, PAIN_WHEN, SECTIONS, TREATMENTS, computeAlerts, displayValue,
  type Activity, type Answers, type Field, type Injury, type Pains, type Surgery,
} from "@/lib/anamnese/form";
import { formatDateTime, todayInSaoPaulo } from "@/lib/utils/format";
import { reviewAnamneseAction } from "./actions";

export const metadata = { title: "Anamnese | Titans Araras" };

const label = (opts: [string, string][], v: string) => opts.find(([k]) => k === v)?.[1] ?? v;

/** Respostas que não são texto simples: lista de dores, lesões, cirurgias e atividades. */
function Rich({ f, a }: { f: Field; a: Answers }) {
  const v = a[f.key];
  if (f.type === "pains") {
    const p = v as Pains | undefined;
    if (!p) return <>-</>;
    if (p.nenhuma) return <>Não sente dor</>;
    return (
      <ul className="flex flex-col gap-0.5">
        {p.itens.map((i) => (
          <li key={i.regiao}>
            <strong>{label(PAIN_REGIONS, i.regiao)}</strong> ({label(PAIN_SIDES, i.lado)}): {i.nota}/10, {label(PAIN_WHEN, i.quando).toLowerCase()}
          </li>
        ))}
        {p.detalhe && <li className="text-muted-foreground">{p.detalhe}</li>}
      </ul>
    );
  }
  if (f.type === "injuries") {
    const list = Object.entries((v as Record<string, Injury>) ?? {}).filter(([, i]) => i?.teve);
    if (list.length === 0) return <>Nenhuma</>;
    return (
      <ul className="flex flex-col gap-0.5">
        {list.map(([k, i]) => (
          <li key={k}>
            <strong>{k === "outra" && i.nome ? i.nome : label(INJURY_TYPES, k)}</strong>
            {i.ano ? `, ${i.ano}` : ""}
            {i.tratamento?.length ? `, ${i.tratamento.map((t) => label(TREATMENTS, t).toLowerCase()).join(" e ")}` : ""}
            {i.ainda ? " · ainda sente" : ""}
          </li>
        ))}
      </ul>
    );
  }
  if (f.type === "surgeries") {
    const list = (v as Surgery[]) ?? [];
    if (list.length === 0) return <>Nenhuma</>;
    return <ul>{list.map((c, i) => <li key={i}>{c.tipo}{c.ano ? ` (${c.ano})` : ""}{c.restricao ? ` · restrição: ${c.restricao}` : ""}</li>)}</ul>;
  }
  if (f.type === "activities") {
    const list = (v as Activity[]) ?? [];
    if (list.length === 0) return <>Nenhuma</>;
    return <ul>{list.map((x, i) => <li key={i}>{x.modalidade}: {x.vezes}x/semana, {x.minutos} min, {x.intensidade}</li>)}</ul>;
  }
  return <>{displayValue(f, v)}</>;
}

export default async function AnamneseAdminPage({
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
  const [submitted, draft, ficha] = await Promise.all([listSubmitted(id), getDraft(id), getFichaStatus(athlete, todayInSaoPaulo())]);
  const latest = submitted[0] ?? null;
  const screening = ficha.screening ? { ...ficha.screening, valid: ficha.valid } : null;
  const alerts = computeAlerts(latest?.answers ?? null, screening);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <Link href={voltar} className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Voltar para a lista
      </Link>
      <AthleteTabs athleteId={id} active="anamnese" voltar={voltar} />
      <div>
        <h1 className="text-2xl">{athlete.full_name}</h1>
        <p className="text-muted-foreground">
          {latest
            ? `Anamnese ${latest.kind === "resumida" ? "resumida " : ""}enviada em ${formatDateTime(latest.submitted_at!)}`
            : draft
              ? "Anamnese começada, ainda não enviada."
              : "Ainda não respondeu a anamnese."}
        </p>
      </div>

      <Panel title="Sinais de alerta">
        <AlertList alerts={alerts} />
        <p className="mt-2 text-xs text-muted-foreground">Orientações práticas de treino da comissão, não diagnóstico médico.</p>
      </Panel>

      {!latest ? (
        <EmptyState icon={ClipboardText} title="Sem anamnese" description="O atleta responde pela área dele, depois de entrar com o CPF e a senha." />
      ) : (
        <>
          <Panel title="Revisão">
            {latest.reviewed_at ? (
              <div className="flex flex-col gap-1 text-sm">
                <p className="flex items-center gap-1.5 font-semibold text-success">
                  <CheckCircle className="size-5" weight="fill" /> Revisada em {formatDateTime(latest.reviewed_at)} por {latest.reviewed_by}
                </p>
                {latest.review_notes && <p className="whitespace-pre-line text-muted-foreground">{latest.review_notes}</p>}
              </div>
            ) : (
              <form action={reviewAnamneseAction.bind(null, id, latest.id)} className="flex flex-col gap-2">
                <Textarea name="notes" placeholder="Anotações da conversa com o atleta (opcional)" maxLength={2000} />
                <Button type="submit" className="self-start">
                  <CheckCircle className="size-5" weight="bold" /> Marcar como revisada
                </Button>
              </form>
            )}
          </Panel>

          {SECTIONS.map((s) => (
            <Panel key={s.id} title={s.title}>
              <dl className="divide-y divide-border text-sm">
                {s.fields.map((f) => (
                  <div key={f.key} className="grid gap-1 py-2 first:pt-0 last:pb-0 sm:grid-cols-[16rem_minmax(0,1fr)] sm:gap-3">
                    <dt className="font-semibold text-muted-foreground">{f.label}</dt>
                    <dd className="min-w-0 break-words whitespace-pre-line"><Rich f={f} a={latest.answers} /></dd>
                  </div>
                ))}
              </dl>
            </Panel>
          ))}

          {submitted.length > 1 && (
            <p className="text-sm text-muted-foreground">
              Anteriores: {submitted.slice(1).map((x) => formatDateTime(x.submitted_at!)).join(" · ")}
            </p>
          )}
        </>
      )}
    </div>
  );
}
