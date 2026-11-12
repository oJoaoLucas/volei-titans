/** Rótulos do financeiro. Sem código de servidor: usado também nos formulários do navegador. */
export const FINANCE_METHODS: [string, string][] = [
  ["pix", "Pix"], ["dinheiro", "Dinheiro"], ["cartao", "Cartão"], ["transferencia", "Transferência"], ["boleto", "Boleto"], ["outro", "Outro"],
];
export const EXPENSE_CATEGORIES: [string, string][] = [
  ["material", "Material (bolas, redes, kit)"], ["quadra", "Quadra e aluguel"], ["arbitragem", "Arbitragem"], ["transporte", "Transporte e viagem"],
  ["uniforme", "Uniforme"], ["alimentacao", "Alimentação"], ["taxas", "Taxas e inscrições"], ["outros", "Outros"],
];
export const methodLabel = (k: string | null | undefined) => FINANCE_METHODS.find(([v]) => v === k)?.[1] ?? "-";
export const categoryLabel = (k: string | null | undefined) => EXPENSE_CATEGORIES.find(([v]) => v === k)?.[1].split(" (")[0] ?? "Outros";
/** Outras entradas: dinheiro que entra e não é mensalidade nem patrocínio. */
export const INCOME_CATEGORIES: [string, string][] = [
  ["rifa", "Rifa (ação entre amigos)"], ["evento", "Evento (festa, jantar, torneio)"], ["doacao", "Doação"],
  ["venda", "Venda (uniforme, camiseta)"], ["premiacao", "Premiação"], ["outros", "Outros"],
];
export const incomeCategoryLabel = (k: string | null | undefined) => INCOME_CATEGORIES.find(([v]) => v === k)?.[1].split(" (")[0] ?? "Outros";
