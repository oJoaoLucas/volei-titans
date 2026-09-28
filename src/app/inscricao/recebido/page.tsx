import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/Logo";

export const metadata = { title: "Inscrição recebida no Titans Araras" };

export default function InscricaoRecebidaPage() {
  return (
    <div className="dark flex min-h-dvh flex-col bg-header text-header-foreground">
      <div className="relative flex flex-1 flex-col items-center justify-center gap-5 overflow-hidden px-6 py-12 text-center">
        <div className="pointer-events-none absolute top-1/2 left-1/2 size-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/40 blur-3xl" />
        <Logo size={120} className="relative drop-shadow-xl" />
        <CheckCircle className="relative size-14 text-gold" weight="fill" />
        <h1 className="relative text-6xl leading-[0.95] md:text-8xl">Inscrição recebida</h1>
        <p className="relative max-w-sm text-lg text-header-foreground/85">
          A comissão técnica vai conferir os seus dados e confirmar o cadastro. Assim que aprovar, entramos em contato com você.
        </p>
      </div>
    </div>
  );
}
