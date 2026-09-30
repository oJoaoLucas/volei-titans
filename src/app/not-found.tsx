import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { House, UserPlus } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Página não encontrada | Titans Araras",
  robots: { index: false },
};

const SIGNUP_HOST = "inscricao.voleititansararas.com.br";
const PANEL_HOST = "painel.voleititansararas.com.br";

/** 404 do sistema todo (inscrição e painel). O botão leva para a parte do sistema do endereço em que a pessoa está. */
export default async function NotFound() {
  const requestHeaders = await headers();
  const host = (requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "").split(",")[0].trim().toLowerCase().split(":")[0];
  const onSignup = host === SIGNUP_HOST;
  const onPanel = host === PANEL_HOST;

  return (
    <main className="public-shell flex min-h-dvh flex-col items-center justify-center bg-[#0a0d19] px-6 py-8 text-center text-white">
      <div className="step-enter flex max-w-md flex-col items-center">
        <Logo size={96} className="drop-shadow-2xl" />
        <p className="mt-4 font-heading text-[5.5rem] leading-none tracking-wide text-gold md:text-[7rem]" aria-hidden="true">
          404
        </p>
        <h1 className="mt-1 text-4xl md:text-5xl">Bola fora!</h1>
        <p className="mt-2 text-base text-white/80 md:text-lg">
          Não encontramos essa página. O endereço pode estar errado ou ela não existe mais.
        </p>

        <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          {!onPanel && (
            <Button asChild variant="gold" size="lg">
              <Link href={onSignup ? "/" : "/inscricao"}>
                <UserPlus className="size-6" weight="bold" /> Ir para a inscrição
              </Link>
            </Button>
          )}
          {!onSignup && (
            <Button asChild variant={onPanel ? "gold" : "outline"} size="lg" className={onPanel ? "" : "border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"}>
              <Link href="/admin">
                <House className="size-6" weight="bold" /> Ir para o painel
              </Link>
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
