import Link from "next/link";
import { EmergencyCall } from "@/components/admin/EmergencyCall";
import { AssociationPanel } from "@/components/admin/AssociationPanel";
import { getSession } from "@/lib/auth/session";
import { seesMoney, seesTeam } from "@/lib/auth/roles";
import { notFound } from "next/navigation";
import { CaretLeft, FileArrowDown, PencilSimple, WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { getAthlete } from "@/lib/data/athletes";
import { getAthleteAttendanceHistory } from "@/lib/data/trainings";
import { listFeesForAthlete } from "@/lib/data/fees";
import { getSettings } from "@/lib/data/settings";
import { getAthletePhotoUrl } from "@/lib/storage/photos";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { AthleteStatusBadge, FeeStatusBadge } from "@/components/brand/StatusBadge";
import { FeeActions } from "@/components/admin/FeeActions";
import { AthleteFeeDialog } from "@/components/admin/AthleteFeeDialog";
import { AthleteActions } from "@/components/admin/AthleteActions";
import { DeleteAthleteButton } from "@/components/admin/DeleteAthleteButton";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/admin/Panel";
import { AthleteTabs } from "@/components/admin/AthleteTabs";
import { POSITION_LABELS, type Position } from "@/lib/positions";
import { MONTH_NAMES, calculateAge, formatCurrency, formatDate, maskCpf, todayInSaoPaulo } from "@/lib/utils/format";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      {/* o rótulo nunca quebra ("E-mail" virava "E-" e "mail"); o valor é que cede e quebra em qualquer ponto (e-mail comprido) */}
      <dt className="shrink-0 whitespace-nowrap text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-semibold [overflow-wrap:anywhere]">{value || "-"}</dd>
    </div>
  );
}

const STATUS_STYLE = {
  presente: "bg-success/15 text-success",
  faltou: "bg-destructive/15 text-destructive",
  justificada: "bg-gold/25 text-gold-text",
} as const;
const STATUS_LETTER = { presente: "P", faltou: "F", justificada: "J" } as const;
const METHOD_LABEL: Record<string, string> = { pix: "Pix", dinheiro: "Dinheiro", cartao: "Cartão" };

export default async function AtletaDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  // volta para a lista com a busca e os filtros de antes (só aceita endereço da própria lista)
  const voltar =
    typeof query.voltar === "string" && /^\/admin\/atletas(\?[^#]*)?$/.test(query.voltar) ? query.voltar : "/admin/atletas";
  const athlete = await getAthlete(id);
  if (!athlete) notFound();
  // cada login vê só a sua parte (ver src/lib/auth/roles.ts): a comissão não vê dinheiro e o financeiro
  // não vê saúde, presença nem as abas de anamnese e avaliações
  const session = await getSession();
  const role = session?.role ?? "comissao";
  const money = seesMoney(role);
  const team = seesTeam(role);

  const [photoUrl, history, fees, settings] = await Promise.all([
    getAthletePhotoUrl(athlete.photo_path),
    team ? getAthleteAttendanceHistory(id) : Promise.resolve([]),
    money ? listFeesForAthlete(id) : Promise.resolve([]),
    getSettings(),
  ]);

  const today = todayInSaoPaulo();
  const feeAmount = athlete.fee_amount !== null ? Number(athlete.fee_amount) : Number(settings.fee_amount);
  const feeDueDay = athlete.fee_due_day ?? settings.due_day;
  const customFee = athlete.fee_amount !== null || athlete.fee_due_day !== null;
  const paidCount = fees.filter((f) => f.status === "pago").length;
  const openFees = fees.filter((f) => f.status !== "pago");
  const overdueCount = openFees.filter((f) => f.due_date < today).length;

  const presences = history.filter((h) => h.status === "presente").length;
  const absences = history.filter((h) => h.status === "faltou").length;
  const justified = history.filter((h) => h.status === "justificada").length;
  const base = history.length - justified;
  const pct = base > 0 ? Math.round((presences / base) * 100) : null;
  const whatsapp = `https://wa.me/55${athlete.phone.replace(/\D/g, "")}`;

  const frequencia =
    history.length === 0 ? (
      <p className="text-muted-foreground">Ainda não tem chamada registrada pra esse atleta.</p>
    ) : (
      <>
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            { label: "Presença", value: pct !== null ? `${pct}%` : "-", tone: "text-foreground" },
            { label: "Presenças", value: presences, tone: "text-success" },
            { label: "Faltas", value: absences, tone: "text-destructive" },
            { label: "Justificadas", value: justified, tone: "text-gold-text" },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-secondary py-3">
              <p className={cn("font-heading text-xl leading-none", s.tone)}>{s.value}</p>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
        <ul className="mt-3 divide-y divide-border">
          {history.slice(0, 8).map((h, i) => (
            <li key={i} className="flex items-center gap-3 py-2.5">
              <span className={cn("flex size-9 items-center justify-center rounded-xl text-sm font-bold", STATUS_STYLE[h.status])}>
                {STATUS_LETTER[h.status]}
              </span>
              <span className="flex-1">
                <span className="font-semibold">{formatDate(h.date)}</span>
                <span className="text-muted-foreground"> {h.categoryName ? `, ${h.categoryName}` : ""}</span>
                {h.reason && <span className="block text-sm text-muted-foreground">{h.reason}</span>}
              </span>
            </li>
          ))}
        </ul>
      </>
    );

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <Link href={voltar} className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Voltar para a lista
      </Link>

      {team && <AthleteTabs athleteId={athlete.id} active="cadastro" voltar={voltar} />}

      {/* resumo */}
      <header className="flex flex-wrap items-center gap-5 rounded-2xl border border-border bg-card p-4 md:p-5">
        <AthleteAvatar name={athlete.full_name} photoUrl={photoUrl} className="size-20 text-xl md:size-24" />
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-2xl md:text-3xl">{athlete.full_name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <AthleteStatusBadge status={athlete.status} />
            {athlete.is_captain && <span className="rounded-full bg-gold/25 px-3 py-1 text-sm font-bold text-gold-text">Capitão</span>}
            <span className="text-sm font-semibold text-muted-foreground">{calculateAge(athlete.birth_date)} anos</span>
            {athlete.position && (
              <span className="text-sm font-semibold text-muted-foreground">{POSITION_LABELS[athlete.position as Position]}</span>
            )}
            {athlete.categories.map((c) => (
              <span key={c.id} className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
                {c.name}
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {team && <AthleteActions athlete={athlete} />}
          {team && (
            <Button variant="outline" asChild>
              <Link href={`/admin/atletas/${athlete.id}/editar`}>
                <PencilSimple className="size-5" /> Editar
              </Link>
            </Button>
          )}
          {athlete.status !== "pendente" && (
            <Button variant="whatsapp" asChild>
              <a href={whatsapp} target="_blank" rel="noreferrer">
                <WhatsappLogo className="size-5" weight="fill" /> WhatsApp
              </a>
            </Button>
          )}
          {team && (
            <Button variant="outline" asChild>
              <a href={`/admin/exportar/ficha/${athlete.id}`}>
                <FileArrowDown className="size-5" /> Ficha em PDF
              </a>
            </Button>
          )}
        </div>
      </header>

      {athlete.status === "recusado" && athlete.rejection_reason && (
        <p className="rounded-2xl bg-destructive/10 px-4 py-3 text-destructive">
          <span className="font-bold">Motivo da recusa:</span> {athlete.rejection_reason}
        </p>
      )}

      {/* o que se usa no atendimento do dia a dia: emergência e saúde */}
      {team && (<div className="grid gap-5 md:grid-cols-2">
        <Panel title="Emergência">
          <dl className="divide-y divide-border">
            <Row label="Contato" value={athlete.emergency_name} />
            <Row label="Parentesco" value={athlete.emergency_relationship} />
            <Row label="Telefone" value={athlete.emergency_phone ? (
              <span className="inline-flex flex-wrap items-center justify-end gap-2">{athlete.emergency_phone} <EmergencyCall phone={athlete.emergency_phone} /></span>
            ) : null} />
          </dl>
        </Panel>
        <Panel title="Saúde">
          <dl className="divide-y divide-border">
            <Row label="Remédio contínuo" value={athlete.continuous_med ? athlete.continuous_med_desc || "Sim" : "Não"} />
            <Row label="Alergia a remédio" value={athlete.drug_allergy ? athlete.drug_allergy_desc || "Sim" : "Não"} />
            <Row label="Doença" value={athlete.disease ? athlete.disease_desc || "Sim" : "Não"} />
          </dl>
        </Panel>
      </div>)}

      {team && (<Panel title="Uso da associação">
        <dl className="mb-3 divide-y divide-border">
          <Row label="Nº de registro" value={athlete.registration_number ? String(athlete.registration_number) : null} />
          <Row label="Data de inscrição" value={formatDate(athlete.created_at)} />
        </dl>
        <AssociationPanel athleteId={athlete.id} isCaptain={!!athlete.is_captain} notes={athlete.staff_notes ?? null} />
      </Panel>)}

      <div className="grid gap-5 md:grid-cols-2">
        <Panel title="Dados pessoais">
          <dl className="divide-y divide-border">
            <Row label="Nascimento" value={`${formatDate(athlete.birth_date)} (${calculateAge(athlete.birth_date)} anos)`} />
            <Row label="Telefone" value={athlete.phone} />
            <Row label="E-mail" value={athlete.email} />
            <Row label="CPF" value={maskCpf(athlete.cpf)} />
            <Row label="Profissão" value={athlete.profession} />
            <Row label="Uniforme" value={athlete.uniform_size} />
            <Row label="Cadastro" value={formatDate(athlete.created_at)} />
          </dl>
          {athlete.adult_declared_at && (
            <p className="mt-3 text-sm text-muted-foreground">
              Declarou ser maior de idade em {formatDate(athlete.adult_declared_at)}.
            </p>
          )}
        </Panel>

        {athlete.guardian_name ? (
          <Panel title="Responsável">
            <dl className="divide-y divide-border">
              <Row label="Nome" value={athlete.guardian_name} />
              <Row label="CPF" value={athlete.guardian_cpf ? maskCpf(athlete.guardian_cpf) : null} />
              <Row label="RG" value={athlete.guardian_rg} />
              <Row label="Telefone" value={athlete.guardian_phone} />
            </dl>
          </Panel>
        ) : (
          team && <Panel title="Frequência">{frequencia}</Panel>
        )}
      </div>

      {team && athlete.guardian_name && <Panel title="Frequência">{frequencia}</Panel>}

      {/* Mensalidade: só quem já é atleta e só para quem vê dinheiro */}
      {money && (athlete.status === "ativo" || athlete.status === "inativo") && (
        <Panel
          title="Mensalidade"
          action={
            <div className="flex flex-wrap gap-2">
              {/* a edição do cadastro é do time; quem vê dinheiro e edita é só o admin */}
              {team && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/admin/atletas/${athlete.id}/editar#mensalidade`}>
                    <PencilSimple className="size-4" /> Mudar valor e dia
                  </Link>
                </Button>
              )}
              <AthleteFeeDialog
                athleteId={athlete.id}
                athleteName={athlete.full_name}
                defaultMonth={today.slice(0, 7)}
                defaultAmount={feeAmount}
                dueDay={feeDueDay}
              />
            </div>
          }
        >
          <p className="text-base">
            <span className="font-bold">{formatCurrency(feeAmount)}</span> por mês, vence todo dia{" "}
            <span className="font-bold">{feeDueDay}</span>
            {!customFee && <span className="text-muted-foreground"> (padrão do time)</span>}
          </p>

          {fees.length === 0 ? (
            <p className="mt-3 text-muted-foreground">
              Nenhuma mensalidade lançada ainda. Ela aparece aqui quando você gerar o mês em Mensalidades ou lançar por aqui.
            </p>
          ) : (
            <>
              <p className="mt-1 text-muted-foreground">
                {paidCount} {paidCount === 1 ? "paga" : "pagas"}
                {openFees.length > 0 && `, ${openFees.length} em aberto`}
                {overdueCount > 0 && <span className="font-semibold text-destructive"> ({overdueCount} atrasada{overdueCount > 1 ? "s" : ""})</span>}
              </p>
              <ul className="mt-2 divide-y divide-border">
                {fees.map((fee) => {
                  const overdue = fee.status === "pendente" && fee.due_date < today;
                  const month = MONTH_NAMES[Number(fee.reference_month.slice(5, 7)) - 1];
                  return (
                    <li key={fee.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="font-heading text-xl leading-none">
                            {month} {fee.reference_month.slice(0, 4)}
                          </span>
                          <FeeStatusBadge status={fee.status} overdue={overdue} />
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {formatCurrency(fee.amount)}
                          {fee.status === "pago" && fee.paid_at
                            ? `, pago em ${formatDate(fee.paid_at?.slice(0, 10))}${fee.payment_method ? ` (${METHOD_LABEL[fee.payment_method]})` : ""}`
                            : `, vence em ${formatDate(fee.due_date)}`}
                        </p>
                      </div>
                      <FeeActions fee={{ ...fee, athletes: athlete }} />
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Panel>
      )}

      {/* zona separada das ações comuns: exclusão definitiva */}
      {team && (<Panel title="Excluir atleta" className="border-destructive/40">
        <p className="max-w-prose text-muted-foreground">
          Apaga de vez o cadastro, a foto, a presença e as mensalidades. Se ele só saiu do time, prefira Inativar.
        </p>
        <div className="mt-3">
          <DeleteAthleteButton athleteId={athlete.id} name={athlete.full_name} />
        </div>
      </Panel>)}
    </div>
  );
}
