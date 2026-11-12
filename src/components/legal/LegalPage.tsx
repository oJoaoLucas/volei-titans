import Link from "next/link";
import { CaretLeft, UserPlus } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/Logo";

export const LEGAL_VERSION = "1.0";
export const LEGAL_UPDATED = "28/09/2026";

/** Moldura das páginas públicas de termos e privacidade (mesmo tema escuro da inscrição). */
export function LegalPage({
  title,
  intro,
  children,
  version = LEGAL_VERSION,
  updated = LEGAL_UPDATED,
}: {
  title: string;
  intro: string;
  children: React.ReactNode;
  /** cada página pode ter a sua versão: mudar a privacidade não muda os termos */
  version?: string;
  updated?: string;
}) {
  return (
    <div className="public-shell dark min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        <Link href="/" aria-label="Voltar para o site do Titans" className="inline-flex">
          <Logo size={72} />
        </Link>

        <h1 className="mt-6 text-3xl leading-[0.95] sm:text-4xl">{title}</h1>
        <p className="mt-3 text-muted-foreground">{intro}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Versão {version}, atualizada em {updated}
        </p>

        <div className="mt-8 flex flex-col gap-8">{children}</div>

        <nav aria-label="Navegação" className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-6 text-sm font-semibold">
          <Link href="/" className="flex items-center gap-1 text-gold hover:underline">
            <CaretLeft className="size-4" weight="bold" /> Voltar para o site
          </Link>
          <Link href="/inscricao" className="flex items-center gap-1 text-foreground hover:underline">
            <UserPlus className="size-4" weight="bold" /> Ir para a inscrição
          </Link>
          <Link href="/termos" className="text-muted-foreground hover:text-foreground">
            Termos de uso
          </Link>
          <Link href="/privacidade" className="text-muted-foreground hover:text-foreground">
            Política de privacidade
          </Link>
        </nav>
      </div>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xl">{title}</h2>
      <div className="mt-2 flex flex-col gap-3 leading-7 text-muted-foreground">{children}</div>
    </section>
  );
}
