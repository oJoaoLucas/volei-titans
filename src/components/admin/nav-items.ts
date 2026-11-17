import {
  CalendarCheck,
  CalendarDots,
  ChartBar,
  Coins,
  ClockCounterClockwise,
  DownloadSimple,
  FirstAid,
  Gear,
  Handshake,
  Receipt,
  Scales,
  Globe,
  HandWaving,
  House,
  Key,
  Newspaper,
  Ruler,
  Stack,
  Tray,
  Users,
  Wallet,
} from "@phosphor-icons/react/dist/ssr";

export type NavItem = {
  href: string;
  label: string;
  icon: typeof House;
  exact?: boolean;
  /** número pendente mostrado ao lado do item */
  badge?: "pending" | "trials" | "open";
};

/** Dia a dia da comissão e, separado, a gestão do time. */
export const NAV_GROUPS: { label: string | null; items: NavItem[] }[] = [
  {
    label: null,
    items: [
      { href: "/admin", label: "Início", icon: House, exact: true },
      { href: "/admin/chamada", label: "Chamada", icon: CalendarCheck, badge: "open" },
      { href: "/admin/agenda", label: "Agenda", icon: CalendarDots },
      { href: "/admin/atletas", label: "Atletas", icon: Users },
      { href: "/admin/inscricoes", label: "Inscrições", icon: Tray, badge: "pending" },
      { href: "/admin/experimentais", label: "Aula experimental", icon: HandWaving, badge: "trials" },
      { href: "/admin/relatorios", label: "Relatórios", icon: ChartBar },
      { href: "/admin/avaliacoes", label: "Avaliação 360", icon: Ruler },
      { href: "/admin/saude", label: "Situação dos atletas", icon: FirstAid },
    ],
  },
  {
    label: "Financeiro",
    items: [
      { href: "/admin/mensalidades", label: "Mensalidades", icon: Wallet },
      { href: "/admin/entradas", label: "Outras entradas", icon: Coins },
      { href: "/admin/gastos", label: "Gastos", icon: Receipt },
      { href: "/admin/patrocinadores", label: "Patrocinadores", icon: Handshake },
      { href: "/admin/prestacao-contas", label: "Prestação de contas", icon: Scales },
    ],
  },
  {
    label: "Gestão",
    items: [
      { href: "/admin/categorias", label: "Turmas", icon: Stack },
      { href: "/admin/acessos", label: "Acesso dos atletas", icon: Key },
      { href: "/admin/site", label: "Site", icon: Globe, exact: true },
      { href: "/admin/site/novidades", label: "Novidades", icon: Newspaper },
      { href: "/admin/exportar", label: "Exportar", icon: DownloadSimple },
      { href: "/admin/historico", label: "Histórico", icon: ClockCounterClockwise },
      { href: "/admin/configuracoes", label: "Configurações", icon: Gear },
    ],
  },
];
