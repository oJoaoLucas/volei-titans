import { ClockCounterClockwise } from "@phosphor-icons/react/dist/ssr";
import { listAuditLog } from "@/lib/data/audit";
import { EmptyState } from "@/components/brand/EmptyState";
import { formatDateTime } from "@/lib/utils/format";

const ACTION_LABELS: Record<string, string> = {
  login: "Entrou no sistema",
  logout: "Saiu do sistema",
  criar_categoria: "Criou categoria",
  editar_categoria: "Editou categoria",
  ativar_categoria: "Ativou categoria",
  desativar_categoria: "Desativou categoria",
  nova_inscricao: "Nova inscrição (link público)",
  pedido_experimental: "Pedido de aula experimental (link público)",
  agendar_experimental: "Marcou aula experimental",
  experimental_novo: "Reabriu pedido de aula experimental",
  experimental_agendada: "Marcou aula experimental",
  experimental_compareceu: "Registrou que compareceu à aula experimental",
  experimental_desistiu: "Encerrou pedido de aula experimental",
  excluir_experimental: "Excluiu pedido de aula experimental",
  cadastrar_atleta: "Cadastrou atleta",
  excluir_atleta: "Excluiu atleta de vez",
  reinscricao: "Nova inscrição de quem tinha sido recusado",
  editar_atleta: "Editou atleta",
  aprovar_atleta: "Aprovou inscrição",
  recusar_atleta: "Recusou a inscrição e apagou os dados",
  inativar_atleta: "Inativou atleta",
  reativar_atleta: "Reativou atleta",
  criar_treino: "Criou treino",
  abrir_chamada: "Abriu chamada",
  salvar_chamada: "Salvou chamada",
  gerar_mensalidades: "Gerou mensalidades do mês",
  marcar_pago: "Registrou pagamento",
  desfazer_pagamento: "Desfez pagamento",
  lancar_mensalidade_avulsa: "Lançou mensalidade avulsa",
  editar_mensalidade: "Editou valor ou vencimento da mensalidade",
  excluir_mensalidade: "Excluiu mensalidade",
  excluir_mensalidades_mes: "Apagou mensalidades pendentes do mês",
  editar_configuracoes: "Editou configurações",
};

export default async function HistoricoPage() {
  const entries = await listAuditLog();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-5xl md:text-6xl">Histórico</h1>

      {entries.length === 0 ? (
        <EmptyState icon={ClockCounterClockwise} title="Nada registrado ainda" />
      ) : (
        <ul className="flex flex-col gap-2">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-card border border-border bg-card px-3 py-3">
              <p className="font-bold">{ACTION_LABELS[entry.action] ?? entry.action}</p>
              <p className="text-sm text-muted-foreground">
                {entry.actor_name} · {formatDateTime(entry.created_at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
