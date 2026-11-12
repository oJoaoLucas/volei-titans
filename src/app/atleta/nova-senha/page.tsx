import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import { NewPasswordForm } from "@/components/atleta/NewPasswordForm";
import { getAthleteSession } from "@/lib/auth/athlete-session";
import { formatCpfInput } from "@/lib/utils/format";

export const metadata = { title: "Criar senha" };
export const dynamic = "force-dynamic";

/** Primeiro acesso (ou depois de a comissão gerar senha nova): o atleta só passa daqui criando a dele. */
export default async function NovaSenhaPage() {
  const session = await getAthleteSession();
  if (!session) redirect("/atleta/entrar");
  const firstName = session.athlete.full_name.trim().split(/\s+/)[0];

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo size={160} className="h-auto w-20 drop-shadow-xl" />
        <div>
          <h1 className="text-3xl">Oi, {firstName}!</h1>
          <p className="mt-1 text-muted-foreground">
            {session.mustChange
              ? "Crie a sua senha. A provisória para de valer assim que você salvar."
              : "Troque a sua senha."}
          </p>
        </div>
      </div>

      <NewPasswordForm cpfFormatted={formatCpfInput(session.athlete.cpf)} />

      {!session.mustChange && (
        <Link href="/atleta" className="text-center font-semibold text-muted-foreground underline">
          Voltar sem trocar
        </Link>
      )}

      <p className="text-center text-sm text-muted-foreground">
        Quando o celular perguntar, toque em <strong className="text-foreground">Salvar senha</strong>. Na próxima vez ele
        preenche sozinho.
      </p>
    </main>
  );
}
