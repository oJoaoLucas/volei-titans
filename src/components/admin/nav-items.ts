import {
  CalendarCheck,
  ChartBar,
  ClockCounterClockwise,
  DownloadSimple,
  Gear,
  HandWaving,
  House,
  Stack,
  Tray,
  Users,
  Wallet,
} from "@phosphor-icons/react/dist/ssr";

export const PRIMARY_NAV = [
  { href: "/admin", label: "Início", icon: House, exact: true },
  { href: "/admin/chamada", label: "Chamada", icon: CalendarCheck },
  { href: "/admin/atletas", label: "Atletas", icon: Users },
  { href: "/admin/inscricoes", label: "Inscrições", icon: Tray, badge: "pending" },
  { href: "/admin/experimentais", label: "Experimental", icon: HandWaving, badge: "trials" },
  { href: "/admin/mensalidades", label: "Mensalidades", icon: Wallet },
  { href: "/admin/relatorios", label: "Relatórios", icon: ChartBar },
] as const;

export const SECONDARY_NAV = [
  { href: "/admin/categorias", label: "Turmas", icon: Stack },
  { href: "/admin/exportar", label: "Exportar", icon: DownloadSimple },
  { href: "/admin/historico", label: "Histórico", icon: ClockCounterClockwise },
  { href: "/admin/configuracoes", label: "Configurações", icon: Gear },
] as const;
