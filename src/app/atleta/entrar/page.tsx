import { redirect } from "next/navigation";
import { Info } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/Logo";
import { AthleteLoginForm } from "@/components/atleta/AthleteLoginForm";
import { getAthleteSession } from "@/lib/auth/athlete-session";

export const metadata = { title: "Entrar" };
export const dynamic = "force-dynamic";

export default async function EntrarPage() {
  const session = await getAthleteSession();
  if (session) redirect(session.mustChange ? "/atleta/nova-senha" : "/atleta");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo size={160} className="h-auto w-24 drop-shadow-xl" />
        <div>
          <h1 className="text-3xl">Minha área</h1>
          <p className="mt-1 text-muted-foreground">Entre com seu CPF e a senha que a comissão mandou.</p>
        </div>
      </div>

      <AthleteLoginForm />

      <div className="flex flex-col gap-3 text-sm text-muted-foreground">
        <p>
          <strong className="text-foreground">Esqueceu a senha?</strong> Fale com a comissão técnica: ela gera uma nova
          e manda no seu WhatsApp.
        </p>
        <p className="flex items-start gap-2 rounded-2xl bg-secondary/60 px-4 py-3">
          <Info className="mt-0.5 size-5 shrink-0 text-gold" weight="fill" />
          <span>
            Abriu pelo WhatsApp? Toque nos três pontinhos e escolha <strong className="text-foreground">Abrir no navegador</strong>.
            Assim o celular salva a senha e você não precisa entrar de novo.
          </span>
        </p>
      </div>
    </main>
  );
}
