import Link from "next/link";
import { CaretLeft, CaretRight, ClockCounterClockwise } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { listAuditPage } from "@/lib/data/audit";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/PageHeader";
import { EmptyState } from "@/components/brand/EmptyState";
import { formatDateTime } from "@/lib/utils/format";

const ACTION_LABELS: Record<string, string> = {
  criar_noticia: "Publicou notícia no site",
  editar_noticia: "Editou notícia do site",
  publicar_noticia: "Mostrou notícia no site",
  esconder_noticia: "Escondeu notícia do site",
  excluir_noticia: "Excluiu notícia do site",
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
  excluir_chamada: "Excluiu uma chamada",
  fechar_chamada: "Fechou uma chamada",
  reabrir_chamada: "Reabriu uma chamada",
  cancelar_chamada: "Cancelou uma chamada",
  gerar_mensalidades: "Gerou mensalidades do mês",
  marcar_pago: "Registrou pagamento",
  desfazer_pagamento: "Desfez pagamento",
  lancar_mensalidade_avulsa: "Lançou mensalidade avulsa",
  editar_mensalidade: "Editou valor ou vencimento da mensalidade",
  excluir_mensalidade: "Excluiu mensalidade",
  excluir_mensalidades_mes: "Apagou mensalidades pendentes do mês",
  editar_configuracoes: "Editou configurações",
  criar_aviso: "Colocou um aviso no quadro da equipe",
  criar_lembrete: "Colocou um lembrete no quadro da equipe",
  criar_reuniao: "Marcou uma reunião no quadro da equipe",
  remover_aviso: "Removeu um item do quadro da equipe",
  editar_chamada: "Editou a data ou o técnico de uma chamada",
  criar_avaliacao: "Lançou uma avaliação na ficha técnica",
  editar_avaliacao: "Editou uma avaliação da ficha técnica",
  excluir_avaliacao: "Excluiu uma avaliação da ficha técnica",
  criar_medida: "Registrou medidas físicas na ficha técnica",
  editar_medida: "Editou medidas físicas da ficha técnica",
  excluir_medida: "Excluiu medidas físicas da ficha técnica",
};

const PAGE_SIZE = 30;

// filtros por assunto: cada um reúne as ações do mesmo tipo
const FILTERS: { key: string; label: string; match: (action: string) => boolean }[] = [
  { key: "todos", label: "Tudo", match: () => true },
  { key: "atletas", label: "Atletas", match: (a) => /atleta|inscricao|experimental|avaliacao|medida/.test(a) },
  { key: "chamadas", label: "Chamadas", match: (a) => /chamada|treino/.test(a) },
  { key: "mensalidades", label: "Mensalidades", match: (a) => /mensalidade|pago|pagamento/.test(a) },
  { key: "turmas", label: "Turmas", match: (a) => /categoria/.test(a) },
  { key: "equipe", label: "Quadro e acesso", match: (a) => /aviso|lembrete|reuniao|login|logout|configuracoes/.test(a) },
];

export default async function HistoricoPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const filter = FILTERS.find((f) => f.key === params.tipo) ?? FILTERS[0];
  const page = Math.max(1, Number.parseInt(typeof params.pagina === "string" ? params.pagina : "1", 10) || 1);
  const actions = filter.key === "todos" ? undefined : Object.keys(ACTION_LABELS).filter(filter.match);

  const { entries, total } = await listAuditPage({ actions, page, pageSize: PAGE_SIZE });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (tipo: string, pagina: number) => {
    const p = new URLSearchParams();
    if (tipo !== "todos") p.set("tipo", tipo);
    if (pagina > 1) p.set("pagina", String(pagina));
    const q = p.toString();
    return `/admin/historico${q ? `?${q}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Histórico"
        description="Registro do que foi feito no sistema e por quem. Só leitura: nada aqui pode ser alterado."
      />

      <nav aria-label="Filtrar por assunto" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={href(f.key, 1)}
            aria-current={filter.key === f.key ? "page" : undefined}
            className={cn(
              "flex h-10 items-center rounded-full px-4 text-base font-semibold transition-[background-color,color] duration-150",
              filter.key === f.key ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/70"
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {entries.length === 0 ? (
        <EmptyState
          icon={ClockCounterClockwise}
          title={total === 0 && filter.key === "todos" ? "Nada registrado ainda" : "Nada neste filtro"}
          description={page > 1 ? "Essa página não existe. Volte para o começo." : undefined}
        />
      ) : (
        <>
          <p className="text-sm font-semibold text-muted-foreground" aria-live="polite">
            {(page - 1) * PAGE_SIZE + 1} a {(page - 1) * PAGE_SIZE + entries.length} de {total} registros
          </p>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
            {entries.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-3">
                <div className="min-w-0">
                  <p className="font-bold">{ACTION_LABELS[entry.action] ?? entry.action}</p>
                  <p className="text-sm text-muted-foreground">por {entry.actor_name}</p>
                </div>
                <p className="text-sm whitespace-nowrap text-muted-foreground">{formatDateTime(entry.created_at)}</p>
              </li>
            ))}
          </ul>

          {pages > 1 && (
            <nav aria-label="Páginas" className="flex items-center justify-between gap-3">
              {page > 1 ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={href(filter.key, page - 1)}>
                    <CaretLeft className="size-4" weight="bold" /> Mais recentes
                  </Link>
                </Button>
              ) : (
                <span />
              )}
              <span className="text-sm font-semibold text-muted-foreground">
                Página {page} de {pages}
              </span>
              {page < pages ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={href(filter.key, page + 1)}>
                    Mais antigas <CaretRight className="size-4" weight="bold" />
                  </Link>
                </Button>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
