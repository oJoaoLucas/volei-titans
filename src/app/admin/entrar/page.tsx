import { Logo } from "@/components/brand/Logo";
import { LoginForm } from "@/components/admin/LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const ended = (await searchParams).sair === "1";
  return (
    <div className="public-shell-navy flex min-h-dvh flex-col bg-header text-header-foreground md:flex-row">
      {/* Marca */}
      <section className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 pt-12 pb-10 text-center md:pb-12">
        <div className="pointer-events-none absolute top-1/2 left-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/40 blur-3xl" />
        <Logo size={230} className="relative drop-shadow-2xl md:!w-[340px] md:!h-auto" />
        <h1 className="relative mt-4 text-4xl md:text-8xl">Titans Araras</h1>
        <p className="relative mt-1 text-base font-medium text-header-foreground/80">Painel do time</p>
      </section>

      {/* Acesso */}
      <section className="flex flex-col justify-center rounded-t-[2.5rem] bg-background px-6 py-10 text-foreground md:w-[28rem] md:rounded-none md:px-12">
        <div className="mx-auto w-full max-w-sm">
          <h2 className="text-3xl">Entrar</h2>
          <p className="mt-2 mb-7 text-muted-foreground">Escolha o seu usuário e digite a senha.</p>
          {ended && (
            <p role="status" className="-mt-3 mb-5 rounded-xl bg-secondary px-3.5 py-2.5 text-sm">
              Sua sessão terminou. Entre de novo.
            </p>
          )}
          <LoginForm />
        </div>
      </section>
    </div>
  );
}
