import { LogOut } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { logoutAction } from "@/app/admin/actions";

export function AdminHeader({ actorName }: { actorName: string }) {
  return (
    <header className="sticky top-0 z-30 bg-header px-4 py-3">
      <div className="mx-auto flex max-w-2xl items-center justify-between">
        <div className="flex items-center gap-2">
          <Logo size={44} />
          <span className="font-heading text-base leading-none tracking-wide text-header-foreground uppercase">
            Titans Araras
          </span>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-pill px-3 py-2 text-sm font-bold text-header-foreground/90 hover:bg-white/10"
            aria-label={`Sair (logado como ${actorName})`}
          >
            <LogOut className="size-4" />
            Sair
          </button>
        </form>
      </div>
    </header>
  );
}
