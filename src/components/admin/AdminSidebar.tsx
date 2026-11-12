import Link from "next/link";
import { SignOut } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/Logo";
import { logoutAction } from "@/app/admin/actions";
import { AdminNav, type NavCounts } from "@/components/admin/AdminNav";
import { ROLE_LABEL, type Role } from "@/lib/auth/roles";

/** Barra lateral azul-marinho do computador (a partir de 1000px). No celular vale o AdminHeader. */
export function AdminSidebar({ counts, role }: { counts: NavCounts; role: Role }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-header text-header-foreground min-[1000px]:flex">
      <Link href="/admin" className="flex h-16 shrink-0 items-center gap-2.5 px-4" aria-label="Ir para o início">
        <Logo size={38} />
        <span className="font-heading text-[1.6rem] leading-none tracking-wide whitespace-nowrap">Titans Araras</span>
      </Link>

      <div className="flex-1 overflow-y-auto px-3 pt-2 pb-4">
        <AdminNav counts={counts} role={role} variant="sidebar" />
      </div>

      {/* sair fica separado das páginas */}
      <form action={logoutAction} className="border-t border-white/15 p-3">
        <p className="px-3.5 pb-1 text-xs text-header-foreground/60">Entrou como <strong className="text-header-foreground/85">{ROLE_LABEL[role]}</strong></p>
        <button
          type="submit"
          className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3.5 text-[0.95rem] font-semibold text-header-foreground/85 transition-colors duration-150 outline-none hover:bg-white/10 hover:text-header-foreground focus-visible:ring-2 focus-visible:ring-gold"
        >
          <SignOut className="size-5" /> Sair
        </button>
      </form>
    </aside>
  );
}
