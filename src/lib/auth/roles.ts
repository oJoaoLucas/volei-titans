/**
 * Papéis do painel e o que cada um acessa. É a regra única: o proxy, o menu, as páginas e as
 * ações do servidor consultam este arquivo. Sem "server-only" porque o proxy também importa.
 *
 * - admin: vê e mexe em tudo.
 * - comissao: o dia a dia do time (atletas, chamada, saúde, avaliações), sem nada de dinheiro.
 * - financeiro: mensalidades (e, depois, patrocinadores e gastos), sem dados de saúde nem avaliações.
 */
export type Role = "admin" | "comissao" | "financeiro";
export const ROLES: Role[] = ["admin", "comissao", "financeiro"];

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin",
  comissao: "Comissão técnica",
  financeiro: "Financeiro",
};

/** Nome que vai para o Histórico. */
export const ROLE_ACTOR: Record<Role, string> = {
  admin: "admin",
  comissao: "comissão técnica",
  financeiro: "financeiro",
};

export const ALL: Role[] = ["admin", "comissao", "financeiro"];
export const TEAM: Role[] = ["admin", "comissao"];
export const MONEY: Role[] = ["admin", "financeiro"];
export const ADMIN_ONLY: Role[] = ["admin"];

export function isRole(v: unknown): v is Role {
  return typeof v === "string" && (ROLES as string[]).includes(v);
}

/** Pode ver valores e mensalidades? */
export const seesMoney = (r: Role) => MONEY.includes(r);
/** Pode ver saúde, anamnese, avaliações e o dia a dia do time? */
export const seesTeam = (r: Role) => TEAM.includes(r);

/**
 * Rotas do painel por papel. Vale o prefixo mais longo que casar; o que não estiver aqui é só do admin.
 * "/admin" sozinho (Início) é de todos: o conteúdo muda conforme o papel.
 */
const ROUTES: [string, Role[]][] = [
  ["/admin/entrar", ALL],
  ["/admin/sair", ALL],
  ["/admin/atletas/novo", TEAM],
  ["/admin/atletas", ALL], // lista e cadastro básico; as abas abaixo são só do time
  ["/admin/mensalidades", MONEY],
  ["/admin/gastos", MONEY],
  ["/admin/entradas", MONEY],
  ["/admin/patrocinadores", MONEY],
  ["/admin/prestacao-contas", MONEY],
  ["/admin/financeiro", MONEY], // comprovantes e logos (arquivos)
  ["/admin/exportar/mensalidades", MONEY],
  ["/admin/exportar/atletas", ALL],
  ["/admin/exportar", ALL], // a página mostra só o que o papel pode baixar
  ["/admin/configuracoes", ALL], // valor padrão da mensalidade só para quem vê dinheiro
  ["/admin/chamada", TEAM],
  ["/admin/agenda", TEAM],
  ["/admin/avisos", TEAM],
  ["/admin/inscricoes", TEAM],
  ["/admin/experimentais", TEAM],
  ["/admin/relatorios", TEAM],
  ["/admin/avaliacoes", TEAM],
  ["/admin/saude", TEAM],
  ["/admin/categorias", TEAM],
  ["/admin/acessos", TEAM],
  ["/admin/site", TEAM],
  ["/admin/historico", ADMIN_ONLY],
];

/** Abas e rotas internas do atleta que só o time vê (saúde, anamnese, avaliações, documentos, edição). */
const ATHLETE_TEAM_ONLY = /^\/admin\/atletas\/[^/]+\/(saude|anamnese|avaliacoes|atestado|assinatura|exportar-dados|editar)(\/|$)/;
const ATHLETE_TEAM_EXPORT = /^\/admin\/exportar\/(ficha|presenca|aniversariantes)(\/|$)/;

export function canAccess(role: Role, pathname: string): boolean {
  if (role === "admin") return true;
  if (pathname === "/admin" || pathname === "/admin/") return true;
  if (ATHLETE_TEAM_ONLY.test(pathname) || ATHLETE_TEAM_EXPORT.test(pathname)) return TEAM.includes(role);
  let best: [string, Role[]] | null = null;
  for (const r of ROUTES) {
    if ((pathname === r[0] || pathname.startsWith(`${r[0]}/`)) && (!best || r[0].length > best[0].length)) best = r;
  }
  return best ? best[1].includes(role) : false;
}
