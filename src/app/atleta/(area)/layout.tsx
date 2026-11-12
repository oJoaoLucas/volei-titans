import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOut } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/Logo";
import { athleteLogoutAction } from "@/app/atleta/actions";
import { getAthleteSession } from "@/lib/auth/athlete-session";

export const dynamic = "force-dynamic";

/**
 * Tudo que fica atrás do login do atleta. A sessão é conferida de verdade aqui (assinatura, atleta ativo e
 * versão da sessão no banco); quem ainda está com a senha provisória só passa depois de criar a sua.
 */
export default async function AreaLayout({ children }: { children: React.ReactNode }) {
  const session = await getAthleteSession();
  if (!session) redirect("/atleta/entrar");
  if (session.mustChange) redirect("/atleta/nova-senha");

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 pb-10">
      <header className="flex items-center justify-between gap-3 py-3">
        <Link href="/atleta" className="flex items-center gap-2.5">
          <Logo size={80} className="h-auto w-9" />
          <span className="font-heading text-xl tracking-wide">Titans Araras</span>
        </Link>
        <form action={athleteLogoutAction}>
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <SignOut className="size-5" /> Sair
          </button>
        </form>
      </header>
      {children}
    </div>
  );
}
