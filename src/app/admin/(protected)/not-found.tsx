import Link from "next/link";
import { House, MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";

/** Quando uma ficha, chamada ou página do painel não existe (ou foi apagada): aparece dentro do painel, com o menu. */
export default function AdminNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
        <MagnifyingGlass className="size-8" weight="duotone" />
      </span>
      <p className="font-heading text-4xl leading-none text-gold-text" aria-hidden="true">
        404
      </p>
      <h1 className="text-2xl">Não encontramos isso</h1>
      <p className="text-muted-foreground">
        Pode ter sido apagado por outra pessoa da equipe ou o endereço está errado. Volte para o início e tente de novo.
      </p>
      <div className="mt-3 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
        <Button asChild variant="gold">
          <Link href="/admin">
            <House className="size-5" weight="bold" /> Ir para o início
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/admin/atletas">Ver atletas</Link>
        </Button>
      </div>
    </div>
  );
}
