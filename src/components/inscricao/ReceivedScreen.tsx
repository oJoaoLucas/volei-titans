import Link from "next/link";
import { CheckCircle, Volleyball } from "@phosphor-icons/react/dist/ssr";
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
        <h1 className="relative text-6xl leading-[0.95] md:text-8xl">{title}</h1>
        <p className="relative max-w-sm text-lg text-header-foreground/85">{message}</p>
        <Button asChild variant="gold" size="lg" className="relative mt-2 w-full max-w-xs">
          <Link href="/inscricao">Concluir</Link>
        </Button>
      </div>
    </div>
  );
}
