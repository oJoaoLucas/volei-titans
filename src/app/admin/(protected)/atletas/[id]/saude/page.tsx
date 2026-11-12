import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft, DownloadSimple, FileText, FirstAid, Signature, Warning } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { getAthlete } from "@/lib/data/athletes";
import { getFichaStatus } from "@/lib/data/ficha-completa";
import { Panel } from "@/components/admin/Panel";
import { AthleteTabs } from "@/components/admin/AthleteTabs";
import { PREGNANCY_QUESTION, SCREENING_QUESTIONS, TERMS, TERMS_VERSION } from "@/lib/terms-v2";
import { formatDate, formatDateTime, todayInSaoPaulo } from "@/lib/utils/format";

export const metadata = { title: "Saúde e termos | Titans Araras" };

const CERT_LABEL = { entregue: "Atestado entregue", pendente: "Atestado pendente", nao_exigido: "Atestado não exigido" } as const;

export default async function SaudePage({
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
  const today = todayInSaoPaulo();
  const ficha = await getFichaStatus(athlete, today);
  const s = ficha.screening;
  const address = [athlete.address_street, athlete.address_number, athlete.address_complement, athlete.address_district,
    athlete.address_city && `${athlete.address_city}/${athlete.address_state}`, athlete.address_cep].filter(Boolean).join(", ");

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <Link href={voltar} className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Voltar para a lista
      </Link>
      <AthleteTabs athleteId={id} active="saude" voltar={voltar} />
      <div>
        <h1 className="text-2xl">{athlete.full_name}</h1>
        <p className="text-muted-foreground">
          Nº de registro {athlete.registration_number ?? "-"} · RG {athlete.rg ?? "não informado"}
        </p>
        <p className="text-sm text-muted-foreground">{address || "Endereço não informado"}</p>
      </div>

      {ficha.pending.length > 0 && (
        <p className="flex items-start gap-2 rounded-xl bg-gold/20 px-4 py-3 text-sm font-semibold text-gold-text">
          <Warning className="mt-0.5 size-5 shrink-0" weight="fill" />
          Falta: {ficha.pending.join(" · ")}. O atleta completa pela área dele.
        </p>
      )}

      <Panel title={<span className="flex items-center gap-2"><FirstAid className="size-6 text-primary" weight="duotone" /> Triagem de saúde</span>}>
        {!s ? (
          <p className="text-muted-foreground">Ainda não preenchida.</p>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <span className={cn("rounded-full px-2.5 py-0.5 font-bold", ficha.valid ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive")}>
                {ficha.valid ? `Válida até ${formatDate(s.valid_until)}` : `Venceu em ${formatDate(s.valid_until)}`}
              </span>
              <span className={cn("rounded-full px-2.5 py-0.5 font-bold", s.certificate_status === "pendente" ? "bg-destructive/10 text-destructive" : "bg-secondary")}>
                {CERT_LABEL[s.certificate_status]}
              </span>
              <span className="text-muted-foreground">Respondida em {formatDateTime(s.signed_at)} por {s.signed_by_name}</span>
            </p>
            <ol className="divide-y divide-border text-sm">
              {SCREENING_QUESTIONS.map((q, i) => {
                const yes = s.answers[`q${i + 1}`] === true;
                return (
                  <li key={i} className="flex items-start justify-between gap-3 py-2">
                    <span>{i + 1}. {q}</span>
                    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-bold", yes ? "bg-destructive text-white" : "bg-secondary")}>{yes ? "SIM" : "Não"}</span>
                  </li>
                );
              })}
              {s.answers.gravidez !== null && s.answers.gravidez !== undefined && (
                <li className="flex items-start justify-between gap-3 py-2">
                  <span>{PREGNANCY_QUESTION}</span>
                  <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs font-bold">{s.answers.gravidez ? "SIM" : "Não"}</span>
                </li>
              )}
            </ol>
            {s.details && <p className="rounded-xl bg-secondary px-3 py-2 text-sm whitespace-pre-line"><strong>Detalhes:</strong> {s.details}</p>}
            <div className="flex flex-col gap-1.5 text-sm">
              <span className="font-semibold">Assinatura</span>
              {s.signature_path ? (
                <>
                  {/* o link redireciona para uma URL temporária (5 min) do bucket privado */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/admin/atletas/${id}/assinatura/${s.id}`} alt={`Assinatura de ${s.signed_by_name}`}
                    className="h-28 w-full max-w-xs rounded-xl border border-border bg-white object-contain" />
                  <span className="text-muted-foreground">Assinada com o dedo por {s.signed_by_name} em {formatDateTime(s.signed_at)} · versão dos termos {TERMS_VERSION}</span>
                </>
              ) : (
                <span className="text-muted-foreground">Sem assinatura desenhada (ficha antiga, só com aceite eletrônico).</span>
              )}
            </div>
          </div>
        )}
      </Panel>

      <Panel title={<span className="flex items-center gap-2"><FileText className="size-6 text-primary" weight="duotone" /> Atestados</span>}>
        {ficha.certificates.length === 0 ? (
          <p className="text-muted-foreground">Nenhum atestado enviado.</p>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {ficha.certificates.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  Enviado em {formatDateTime(c.created_at)}
                  {c.doctor_name ? ` · Dr(a). ${c.doctor_name}` : ""}{c.doctor_crm ? ` · CRM ${c.doctor_crm}` : ""}{c.issued_on ? ` · emitido em ${formatDate(c.issued_on)}` : ""}
                </span>
                <a href={`/admin/atletas/${id}/atestado/${c.id}`} target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline">
                  Abrir
                </a>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={<span className="flex items-center gap-2"><Signature className="size-6 text-primary" weight="duotone" /> Termos aceitos</span>}>
        <ul className="divide-y divide-border text-sm">
          {TERMS.map((t) => {
            const c = ficha.consents[t.kind];
            return (
              <li key={t.kind} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="font-semibold">{t.title}</span>
                <span className={cn("text-muted-foreground", c && !c.accepted && "font-bold text-destructive")}>
                  {!c
                    ? "Sem resposta"
                    : `${c.accepted ? "Concordou" : "Não concordou"} em ${formatDateTime(c.created_at)}${c.relationship ? ` (${c.accepted_by_name}, ${c.relationship})` : ""}${c.terms_version !== TERMS_VERSION ? " · versão antiga" : ""}`}
                </span>
              </li>
            );
          })}
        </ul>
      </Panel>

      <a
        href={`/admin/atletas/${id}/exportar-dados`}
        className="inline-flex h-10 w-fit items-center gap-2 rounded-full border border-input px-4 text-sm font-semibold hover:bg-secondary"
      >
        <DownloadSimple className="size-5" /> Baixar todos os dados deste atleta (pedido LGPD)
      </a>
    </div>
  );
}
