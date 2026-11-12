"use client";

import { useRouter } from "next/navigation";
import { SignOut } from "@phosphor-icons/react/dist/ssr";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { revokeSessionsAction } from "@/app/admin/(protected)/configuracoes/actions";
import { ROLE_LABEL, ROLES, type Role } from "@/lib/auth/roles";

const when = (ms: number) =>
  new Date(ms).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

/** Senha vazou: troca a senha e derruba quem já estava dentro com ela. Só o admin vê. */
export function SessionRevoke({ last }: { last: Partial<Record<Role, number>> }) {
  const router = useRouter();
  const run = async (target: Role | "todos") => {
    await revokeSessionsAction(target);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
        <li>
          Troque a senha desse usuário: o hash novo vai na Vercel (variável <code>ADMIN_PASSWORD_HASH</code>, <code>COMISSAO_PASSWORD_HASH</code> ou{" "}
          <code>FINANCEIRO_PASSWORD_HASH</code>) e depois um Redeploy. A senha antiga para de entrar.
        </li>
        <li>Toque abaixo para tirar do painel todos os aparelhos que já tinham entrado com ela. Cada um vai precisar entrar de novo.</li>
      </ol>
      <ul className="divide-y divide-border rounded-2xl border border-border">
        {ROLES.map((r) => (
          <li key={r} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1 basis-44">
              <p className="font-bold">{ROLE_LABEL[r]}</p>
              <p className="text-sm text-muted-foreground">{last[r] ? `Última vez: ${when(last[r]!)}` : "Nunca desconectado"}</p>
            </div>
            <ConfirmButton
              variant="outline"
              title={`Desconectar todos do ${ROLE_LABEL[r]}?`}
              description={
                r === "admin"
                  ? "Todo aparelho que entrou como Admin sai do painel. Este aparelho continua dentro."
                  : `Todo aparelho que entrou como ${ROLE_LABEL[r]} sai do painel e precisa entrar de novo.`
              }
              confirmLabel="Desconectar"
              successMessage="Aparelhos desconectados."
              errorMessage="Não deu agora. Se for a primeira vez, falta rodar a atualização 0028 do banco."
              onConfirm={() => run(r)}
            >
              <SignOut className="size-4" /> Desconectar aparelhos
            </ConfirmButton>
          </li>
        ))}
      </ul>
      <ConfirmButton
        variant="destructive"
        className="w-fit"
        title="Desconectar todo mundo?"
        description="Todos os aparelhos dos 3 usuários saem do painel. Este aparelho continua dentro."
        confirmLabel="Desconectar todos"
        successMessage="Todos os aparelhos foram desconectados."
        errorMessage="Não deu agora. Se for a primeira vez, falta rodar a atualização 0028 do banco."
        onConfirm={() => run("todos")}
      >
        <SignOut className="size-4" /> Desconectar todo mundo
      </ConfirmButton>
    </div>
  );
}
