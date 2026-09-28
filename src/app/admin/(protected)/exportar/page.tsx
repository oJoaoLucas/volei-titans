import { Cake, ChartBar, Users, Wallet } from "@phosphor-icons/react/dist/ssr";
import { DownloadMenu } from "@/components/admin/DownloadMenu";
import { todayInSaoPaulo } from "@/lib/utils/format";

export default function ExportarPage() {
  const yyyyMm = todayInSaoPaulo().slice(0, 7);

  const items = [
    { icon: Users, title: "Atletas", description: "Todos os ativos", href: "/admin/exportar/atletas?status=ativo" },
    {
      icon: ChartBar,
      title: "Presença do mês",
      description: yyyyMm,
      href: `/admin/exportar/presenca?mes=${yyyyMm}`,
    },
    {
      icon: Wallet,
      title: "Mensalidades do mês",
      description: yyyyMm,
      href: `/admin/exportar/mensalidades?mes=${yyyyMm}`,
    },
    {
      icon: Cake,
      title: "Aniversariantes do mês",
      description: yyyyMm,
      href: `/admin/exportar/aniversariantes?mes=${yyyyMm.slice(5, 7)}`,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-5xl md:text-6xl">Exportar</h1>
      <p className="text-muted-foreground">
        Baixe os dados em CSV, Excel ou PDF. Nas telas de Atletas, Presença e Mensalidades, o botão
        &quot;Baixar&quot; já respeita os filtros que você escolheu ali.
      </p>

      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li key={item.title} className="flex items-center justify-between gap-3 py-4">
            <div className="flex items-center gap-3">
              <item.icon className="size-7 text-primary" weight="duotone" />
              <div>
                <p className="text-lg font-bold">{item.title}</p>
                <p className="text-muted-foreground">{item.description}</p>
              </div>
            </div>
            <DownloadMenu baseHref={item.href} />
          </li>
        ))}
      </ul>
    </div>
  );
}
