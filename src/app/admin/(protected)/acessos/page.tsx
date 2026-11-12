import { Key, UserMinus } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { listAthletes } from "@/lib/data/athletes";
import { listCategories } from "@/lib/data/categories";
import { accessStatus, listAthleteLogins, type AccessStatus } from "@/lib/data/athlete-logins";
import { AccessButton } from "@/components/admin/AccessButton";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { TurmaFilter } from "@/components/admin/TurmaFilter";
import { EmptyState } from "@/components/brand/EmptyState";
import { ATHLETE_AREA_URL } from "@/lib/athlete-area";
import { categoryNames } from "@/lib/utils/format";
import { revokeAccessAction } from "./actions";

export const metadata = { title: "Acesso dos atletas | Titans Araras" };

function fmt(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function StatusLabel({ s }: { s: AccessStatus }) {
  const [text, tone] =
    s.kind === "ativo"
      ? [s.lastLoginAt ? `Entrou em ${fmt(s.lastLoginAt)}` : "Com senha própria", "bg-success/15 text-success"]
      : s.kind === "provisoria"
        ? s.expired
          ? ["Senha provisória vencida", "bg-destructive/10 text-destructive"]
          : [`Senha enviada, vale até ${fmt(s.expiresAt)}`, "bg-gold/25 text-gold-text"]
        : ["Sem acesso", "bg-secondary text-secondary-foreground"];
  return <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-xs font-bold", tone)}>{text}</span>;
}

export default async function AcessosPage({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const params = await searchParams;
  const categoryId = typeof params.categoria === "string" && params.categoria ? params.categoria : null;
  const [athletes, logins, categories] = await Promise.all([
    listAthletes({ status: "ativo", categoryId }),
    listAthleteLogins(),
    listCategories({ onlyActive: true }),
  ]);
  const rows = athletes.map((a) => ({ a, s: accessStatus(logins.get(a.id)) }));
  const ativos = rows.filter((r) => r.s.kind === "ativo").length;
  const enviados = rows.filter((r) => r.s.kind === "provisoria" && !r.s.expired).length;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Acesso dos atletas"
        description={
          <>
            Cada atleta entra em <strong className="text-foreground">{ATHLETE_AREA_URL.replace("https://", "")}</strong> com o CPF e uma
            senha. Toque em <strong className="text-foreground">Gerar acesso</strong>: a senha provisória vale 3 dias e o atleta cria a dele no
            primeiro acesso. Esqueceu a senha? Gere outra.
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-semibold text-muted-foreground">
          {ativos} com senha própria · {enviados} com senha enviada · {rows.length - ativos - enviados} sem acesso
        </p>
        <TurmaFilter categories={categories} />
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Key} title="Nenhum atleta ativo" description="Só atletas ativos podem ter acesso à área do atleta." />
      ) : (
        <Panel>
          <ul className="divide-y divide-border">
            {rows.map(({ a, s }) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-base leading-tight font-bold">{a.full_name}</p>
                  <p className="text-sm text-muted-foreground">{categoryNames(a.categories)}</p>
                  <div className="mt-1">
                    <StatusLabel s={s} />
                  </div>
                </div>
                {/* colunas fixas (botão de largura fixa + espaço do "tirar acesso" mesmo vazio): tudo alinhado na lista */}
                <div className="ml-auto grid grid-cols-[9rem_2.25rem] items-center gap-1">
                  <AccessButton athleteId={a.id} name={a.full_name} hasAccess={s.kind !== "sem_acesso"} />
                  {s.kind === "sem_acesso" ? (
                    <span aria-hidden />
                  ) : (
                    <ConfirmButton
                      variant="ghost"
                      className="h-9 w-9 shrink-0 px-0 text-muted-foreground"
                      label={`Tirar acesso: ${a.full_name}`}
                      title="Tirar o acesso?"
                      description="A senha para de valer e o atleta sai da área dele na hora. Dá pra gerar um acesso novo depois."
                      confirmLabel="Tirar acesso"
                      successMessage="Acesso retirado."
                      onConfirm={revokeAccessAction.bind(null, a.id)}
                    >
                      <UserMinus className="size-5" />
                    </ConfirmButton>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
