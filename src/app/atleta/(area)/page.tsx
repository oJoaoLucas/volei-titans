import Link from "next/link";
import { CalendarCheck, ChartLineUp, CheckCircle, ClipboardText, IdentificationCard, Key, PencilSimple } from "@phosphor-icons/react/dist/ssr";
import { requireAthleteSession } from "@/lib/auth/athlete-session";
import { getMyAttendance, type AttendanceCount } from "@/lib/data/athlete-area";
import { getFichaStatus } from "@/lib/data/ficha-completa";
import { getDraft, listSubmitted } from "@/lib/data/anamnese";
import { listAthleteAssessments } from "@/lib/data/avaliacoes";
import { MONTH_NAMES, categoryNames, formatDate, maskCpf, todayInSaoPaulo } from "@/lib/utils/format";

export const metadata = { title: "Minha área" };

function Card({ title, icon: Icon, action, children }: {
  title: string;
  icon: typeof CalendarCheck;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-card px-4 py-3.5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl">
          <Icon className="size-5 text-gold" weight="duotone" /> {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Counts({ c }: { c: AttendanceCount }) {
  return (
    <p className="text-sm text-muted-foreground">
      {c.presente} {c.presente === 1 ? "presença" : "presenças"} · {c.faltou} {c.faltou === 1 ? "falta" : "faltas"}
      {c.justificada > 0 ? ` · ${c.justificada} ${c.justificada === 1 ? "justificada" : "justificadas"}` : ""}
    </p>
  );
}

export default async function AtletaHome({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const params = await searchParams;
  const { athlete } = await requireAthleteSession();
  const today = todayInSaoPaulo();
  const [presence, ficha, draft, submitted] = await Promise.all([
    getMyAttendance(athlete.id, today),
    getFichaStatus(athlete, today),
    getDraft(athlete.id),
    listSubmitted(athlete.id),
  ]);
  const evaluations = await listAthleteAssessments(athlete.id, { onlyClosed: true, onlyReleased: true });
  const anamneseDone = submitted.length > 0;
  const nextDate = evaluations[0]?.next_date ?? null;
  const onlyCertificate = ficha.pending.length === 1 && ficha.pending[0] === "Enviar o atestado médico";
  const firstName = athlete.full_name.trim().split(/\s+/)[0];
  const monthName = MONTH_NAMES[Number(today.slice(5, 7)) - 1];

  const dados: [string, string][] = [
    ["Nome", athlete.full_name],
    ["Nascimento", formatDate(athlete.birth_date)],
    ["CPF", maskCpf(athlete.cpf)],
    ["Telefone", athlete.phone],
    ["E-mail", athlete.email ?? "Não informado"],
    ["Urgência", `${athlete.emergency_name}${athlete.emergency_relationship ? ` (${athlete.emergency_relationship})` : ""} · ${athlete.emergency_phone}`],
  ];

  return (
    <main className="flex flex-col gap-3">
      {params["bem-vindo"] && (
        <p role="status" className="flex items-start gap-2 rounded-xl bg-emerald-500/15 px-3.5 py-2.5 text-sm font-semibold text-emerald-300">
          <CheckCircle className="mt-0.5 size-5 shrink-0" weight="fill" />
          Senha criada! Da próxima vez, entre com o CPF e essa senha.
        </p>
      )}

      {(params.ficha || params.atestado || params.anamnese) && (
        <p role="status" className="flex items-start gap-2 rounded-xl bg-emerald-500/15 px-3.5 py-2.5 text-sm font-semibold text-emerald-300">
          <CheckCircle className="mt-0.5 size-5 shrink-0" weight="fill" />
          {params.ficha ? "Ficha enviada! A comissão já consegue ver." : params.anamnese ? "Anamnese enviada! Obrigado." : "Atestado enviado! A comissão já consegue ver."}
        </p>
      )}

      <div className="pb-1">
        <h1 className="text-2xl">Oi, {firstName}!</h1>
        <p className="text-sm text-muted-foreground">{categoryNames(athlete.categories)}</p>
      </div>

      {ficha.pending.length > 0 ? (
        <section className="rounded-2xl border border-gold/50 bg-gold/10 px-4 py-3.5">
          <h2 className="flex items-center gap-2 text-xl">
            <ClipboardText className="size-5 text-gold" weight="duotone" /> {onlyCertificate ? "Falta o atestado" : "Complete sua ficha"}
          </h2>
          <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">
            {ficha.pending.map((p) => <li key={p}>{p}</li>)}
          </ul>
          <Link
            href={onlyCertificate ? "/atleta/atestado" : "/atleta/ficha"}
            className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-full bg-gold px-4 font-bold text-gold-foreground hover:bg-gold/90"
          >
            {onlyCertificate ? "Enviar atestado" : ficha.screening && !ficha.valid ? "Renovar minha ficha" : "Preencher minha ficha"}
          </Link>
        </section>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CheckCircle className="size-5 shrink-0 text-emerald-300" weight="fill" />
          Ficha em dia até {formatDate(ficha.screening!.valid_until)}.
          {ficha.expiringSoon && <Link href="/atleta/ficha" className="font-semibold text-foreground underline">Renovar</Link>}
        </p>
      )}

      {!anamneseDone && (
        <section className="rounded-2xl border border-gold/50 bg-gold/10 px-4 py-3.5">
          <h2 className="flex items-center gap-2 text-xl">
            <ClipboardText className="size-5 text-gold" weight="duotone" /> {draft ? "Continue a anamnese" : "Responda a anamnese"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Perguntas sobre você, lesões, dores e objetivos. Uns 15 minutos.</p>
          <Link href="/atleta/anamnese" className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-full bg-gold px-4 font-bold text-gold-foreground hover:bg-gold/90">
            {draft ? "Continuar de onde parei" : "Começar"}
          </Link>
        </section>
      )}

      <Card title="Minha presença" icon={CalendarCheck}>
        {presence.year.total === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma chamada fechada com você este ano.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs font-semibold text-muted-foreground">{monthName}</p>
              <p className="font-heading text-2xl leading-none">{presence.month.pct ?? "-"}{presence.month.pct !== null && "%"}</p>
              {presence.month.total > 0 ? <Counts c={presence.month} /> : <p className="text-sm text-muted-foreground">Sem chamada no mês.</p>}
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground">No ano</p>
              <p className="font-heading text-2xl leading-none">{presence.year.pct}%</p>
              <Counts c={presence.year} />
            </div>
          </div>
        )}
      </Card>

      <Card title="Minhas avaliações" icon={ChartLineUp}>
        {nextDate && (
          <div className="mb-2 rounded-xl bg-secondary px-3 py-2.5 text-sm">
            <p>
              <strong>Próxima avaliação:</strong>{" "}
              {nextDate >= today ? `por volta de ${formatDate(nextDate)}` : "a comissão vai marcar a data"}
            </p>
            {/* só o que está no material do Prof. Fagner (guia de fotos e apresentação do ciclo); ele pode completar */}
            <details className="mt-1">
              <summary className="cursor-pointer font-semibold text-gold">Como se preparar para o dia</summary>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-muted-foreground">
                <li>Roupa de treino justa (short e top ou camiseta justa) para as fotos. As fotos são tiradas descalço.</li>
                <li>Coma um lanche leve até 2 horas antes. Não venha em jejum.</li>
                <li>Durma bem na noite anterior (pelo menos 6 horas).</li>
                <li>Está com dor ou lesão? Avise o professor antes de começar.</li>
                <li>Tem aquecimento de 10 minutos antes dos testes. Chegue no horário.</li>
              </ul>
            </details>
          </div>
        )}
        {evaluations.length === 0 ? (
          <p className="text-sm text-muted-foreground">Quando o professor liberar uma avaliação, ela aparece aqui.</p>
        ) : (
          <ul className="divide-y divide-border">
            {evaluations.map((e) => (
              <li key={e.id}>
                <Link href={`/atleta/avaliacoes/${e.id}`} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span><strong>{e.number}ª avaliação</strong> · {formatDate(e.assessed_on)}</span>
                  <span className="font-semibold text-gold">Ver</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card
        title="Meus dados"
        icon={IdentificationCard}
        action={
          <Link href="/atleta/meus-dados" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-input px-3 text-sm font-semibold hover:bg-secondary">
            <PencilSimple className="size-4" /> Corrigir
          </Link>
        }
      >
        <dl className="divide-y divide-border">
          {dados.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 py-1.5 text-sm first:pt-0 last:pb-0">
              <dt className="font-semibold text-muted-foreground">{k}</dt>
              <dd className="min-w-0 break-words">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-muted-foreground">Nome, CPF e nascimento só a comissão corrige.</p>
      </Card>

      <Link href="/atleta/nova-senha" className="inline-flex h-10 items-center gap-2 self-start rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground">
        <Key className="size-5" /> Trocar minha senha
      </Link>
    </main>
  );
}
