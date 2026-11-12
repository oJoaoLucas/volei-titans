import Link from "next/link";
import { CheckCircle, UserPlus, Volleyball } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";

/** Tela de "recebemos" depois de enviar a ficha ou o pedido de aula experimental. */
export function ReceivedScreen({
  title,
  message,
  kind = "inscricao",
}: {
  title: string;
  message: string;
  kind?: "inscricao" | "experimental";
}) {
  const Icon = kind === "experimental" ? Volleyball : CheckCircle;
  return (
    <div className="public-shell-navy dark flex min-h-dvh flex-col bg-header text-header-foreground">
      <div className="relative flex flex-1 flex-col items-center justify-center gap-5 overflow-hidden px-6 py-12 text-center">
        <div className="pointer-events-none absolute top-1/2 left-1/2 size-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/40 blur-3xl" />
        <Logo size={100} className="relative drop-shadow-xl" />
        <Icon className="relative size-14 text-gold" weight="fill" />
        <h1 className="relative text-4xl leading-[0.95] md:text-8xl">{title}</h1>
        <p className="relative max-w-sm text-base text-header-foreground/85">{message}</p>
        <div className="relative mt-2 flex w-full max-w-xs flex-col gap-3">
          {kind === "inscricao" ? (
            <>
              {/* quem inscreve mais de uma pessoa (filho, amigo) volta direto para uma ficha em branco */}
              <Button asChild variant="gold" size="lg" className="w-full">
                <Link href="/inscricao">
                  <UserPlus className="size-6" weight="bold" /> Fazer nova inscrição
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full border-white/30 bg-transparent text-header-foreground hover:bg-white/10 hover:text-header-foreground"
              >
                <Link href="/inscricao">Concluir</Link>
              </Button>
            </>
          ) : (
            <Button asChild variant="gold" size="lg" className="w-full">
              <Link href="/inscricao">Concluir</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
