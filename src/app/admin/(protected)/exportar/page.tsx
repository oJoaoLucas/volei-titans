import { Cake, ChartBar, Users, Wallet } from "@phosphor-icons/react/dist/ssr";
import { DownloadMenu } from "@/components/admin/DownloadMenu";
import { PageHeader } from "@/components/admin/PageHeader";
import { MONTH_NAMES, todayInSaoPaulo } from "@/lib/utils/format";
import { getSession } from "@/lib/auth/session";
import { canAccess } from "@/lib/auth/roles";

export default async function ExportarPage() {
  const role = (await getSession())?.role ?? "comissao";
  const yyyyMm = todayInSaoPaulo().slice(0, 7);
  const monthLabel = `${MONTH_NAMES[Number(yyyyMm.slice(5, 7)) - 1]} de ${yyyyMm.slice(0, 4)}`;

  const items = [
    {
      icon: Users,
      title: "Atletas ativos",
      content: "Nome, telefone, turma, uniforme, situação e data de inscrição.",
      scope: "Todos os atletas ativos, de todas as turmas.",
      href: "/admin/exportar/atletas?status=ativo",
    },
    {
      icon: ChartBar,
      title: "Presença do mês",
      content: "Presente, falta e justificada de cada atleta em cada chamada, com o percentual.",
      scope: `Período: ${monthLabel}, todas as turmas.`,
      href: `/admin/exportar/presenca?mes=${yyyyMm}`,
    },
    {
      icon: Wallet,
      title: "Mensalidades do mês",
      content: "Atleta, valor, vencimento e situação do pagamento.",
      scope: `Período: ${monthLabel}.`,
      href: `/admin/exportar/mensalidades?mes=${yyyyMm}`,
    },
    {
      icon: Cake,
      title: "Aniversariantes do mês",
      content: "Nome, data de nascimento e telefone de quem faz aniversário.",
      scope: `Período: ${monthLabel}.`,
      href: `/admin/exportar/aniversariantes?mes=${yyyyMm.slice(5, 7)}`,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Exportar"
        description="Baixe os dados em CSV, Excel ou PDF. Para outro período ou turma, use o botão Baixar dentro das telas de Atletas, Relatórios e Mensalidades: ele segue os filtros que você escolheu ali."
      />

      <ul className="grid gap-4 md:grid-cols-2">
        {items.filter((item) => canAccess(role, item.href.split("?")[0])).map((item) => (
          <li key={item.title} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-4 md:p-5">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <item.icon className="size-7" weight="duotone" />
              </span>
              <div className="min-w-0">
                <h2 className="text-xl">{item.title}</h2>
                <p className="mt-1 text-muted-foreground">{item.content}</p>
                <p className="mt-1 text-sm font-semibold">{item.scope}</p>
              </div>
            </div>
            <div className="mt-auto">
              <DownloadMenu baseHref={item.href} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
