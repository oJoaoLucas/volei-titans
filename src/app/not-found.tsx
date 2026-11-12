import type { Metadata } from "next";
import { Logo } from "@/components/brand/Logo";
import Link from "next/link";
import { House } from "@phosphor-icons/react/dist/ssr";

export const metadata: Metadata = {
  title: "Página não encontrada | Titans Araras",
  robots: { index: false },
};

/**
 * 404 do sistema todo (site, inscrição e painel). Um botão só: o proxy leva "/" para o lugar certo
 * de cada endereço. Sem ler host aqui, porque isso (headers()) deixava o app inteiro dinâmico.
 */
export default function NotFound() {
  return (
    <main className="public-shell flex min-h-dvh flex-col items-center justify-center bg-[#0a0d19] px-6 py-8 text-center text-white">
      <div className="step-enter flex max-w-md flex-col items-center">
        <Logo size={96} className="drop-shadow-2xl" />
        <p className="mt-4 font-heading text-[5.5rem] leading-none tracking-wide text-gold md:text-[7rem]" aria-hidden="true">
          404
        </p>
        <h1 className="mt-1 text-2xl md:text-3xl">Bola fora!</h1>
        <p className="mt-2 text-base text-white/80 md:text-base">
          Não encontramos essa página. O endereço pode estar errado ou ela não existe mais.
        </p>

        <Link
          href="/"
          className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-pill bg-gold px-7 text-base font-bold whitespace-nowrap text-gold-foreground transition-all hover:bg-gold/90 active:translate-y-px focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <House className="size-6" weight="bold" /> Voltar ao início
        </Link>
      </div>
    </main>
  );
}
