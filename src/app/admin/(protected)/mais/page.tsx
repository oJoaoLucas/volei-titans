import Link from "next/link";
import { Layers, Download, History, Settings, ChevronRight, LogOut } from "lucide-react";
import { logoutAction } from "@/app/admin/actions";

const ITEMS = [
  { href: "/admin/categorias", label: "Categorias", icon: Layers },
  { href: "/admin/exportar", label: "Exportar", icon: Download },
  { href: "/admin/historico", label: "Histórico", icon: History },
  { href: "/admin/configuracoes", label: "Configurações", icon: Settings },
];

export default function MaisPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl">Mais</h1>
      <div className="flex flex-col gap-3">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-card border border-border bg-card px-4 py-4"
            >
              <Icon className="size-6 text-primary" />
              <span className="flex-1 text-lg font-bold">{item.label}</span>
              <ChevronRight className="size-5 text-muted-foreground" />
            </Link>
          );
        })}

        <form action={logoutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-card border border-border bg-card px-4 py-4 text-left"
          >
            <LogOut className="size-6 text-destructive" />
            <span className="flex-1 text-lg font-bold text-destructive">Sair</span>
          </button>
        </form>
      </div>
    </div>
  );
}
