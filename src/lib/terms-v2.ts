/**
 * Termos da ficha completa (Ciclo 360°). Cada finalidade tem o seu aceite, guardado com a versão e o
 * hash do texto exato (tabela consents). Base: Ficha Única do Prof. Fagner (seções 4 a 8) + LGPD.
 * RASCUNHO: revisar com advogado antes de tratar como definitivo. Ao mudar qualquer texto, suba a versão.
 */
export const TERMS_VERSION = "2026-11-rascunho-1";

export type ConsentKind =
  | "saude"
  | "lgpd"
  | "responsabilidade"
  | "imagem_divulgacao"
  | "imagem_interna"
  | "maioridade"
  | "responsavel_legal";

export type Term = {
  kind: ConsentKind;
  title: string;
  paragraphs: string[];
  /** obrigatório para concluir a ficha; os de imagem a pessoa pode recusar */
  required: boolean;
};

const ASSOC = "Associação Esportiva Titans Araras";

export const TERMS: Term[] = [
  {
    kind: "saude",
    title: "Uso dos meus dados de saúde",
    required: true,
    paragraphs: [
      `Autorizo a ${ASSOC} a guardar e usar os dados de saúde que eu informar (triagem de saúde, atestado médico, lesões, dores, hábitos e resultados de avaliações físicas) só para cuidar da minha segurança nos treinos, adaptar as atividades e acompanhar a minha evolução.`,
      "Esses dados ficam visíveis apenas para a comissão técnica e para mim. Não são vendidos, não vão para redes sociais e não são passados a terceiros, a não ser em emergência médica ou por obrigação legal.",
      "Os dados de saúde são apagados até 12 meses depois que eu deixar o time, salvo o que a lei mandar guardar.",
    ],
  },
  {
    kind: "lgpd",
    title: "Tratamento dos meus dados pessoais (LGPD)",
    required: true,
    paragraphs: [
      `Autorizo a ${ASSOC} a coletar, guardar e usar meus dados pessoais para cadastro, comunicação, organização de treinos, avaliações, eventos e cumprimento de obrigações legais, conforme a Lei nº 13.709/2018 (LGPD).`,
      "Posso pedir a qualquer momento acesso aos meus dados, correção ou exclusão, e posso revogar este consentimento, pelo contato da comissão informado no site.",
    ],
  },
  {
    kind: "responsabilidade",
    title: "Termo de responsabilidade e isenção",
    required: true,
    paragraphs: [
      `Declaro que as informações desta ficha e as respostas da triagem de saúde são verdadeiras e completas, que estou em condições de participar das atividades e avaliações da ${ASSOC} e que vou manter esses dados atualizados.`,
      "Sei que o vôlei envolve riscos de lesão (entorses, quedas, choques, lesões musculares e articulares) e participo por vontade própria.",
      `Não apresentar, esquecer ou deixar de anexar o atestado médico, quando exigido, é de minha inteira responsabilidade (ou do meu responsável legal). A ${ASSOC}, sua diretoria, treinadores e colaboradores ficam isentos de responsabilidade por intercorrências decorrentes de atividade praticada sem a liberação médica ou por omissão de dados de saúde, exceto nos casos em que a lei não permite essa isenção.`,
    ],
  },
  {
    kind: "imagem_divulgacao",
    title: "Uso da minha imagem na divulgação do time",
    required: false,
    paragraphs: [
      `Autorizo a ${ASSOC} a usar minha imagem e voz em fotos e vídeos de divulgação do time (redes sociais, site e impressos), sem pagamento. Posso mudar essa escolha quando quiser.`,
      "Recusar não muda nada na minha participação no time.",
    ],
  },
  {
    kind: "imagem_interna",
    title: "Fotos e vídeos das minhas avaliações (uso interno)",
    required: false,
    paragraphs: [
      "Autorizo a comissão técnica a tirar fotos de postura e filmar meus fundamentos nas avaliações, só para acompanhar a minha evolução técnica.",
      "Essas imagens ficam guardadas com a comissão, não vão para grupos nem redes sociais e não são usadas na divulgação sem me perguntar antes. Sem esta autorização, a comissão não registra fotos e vídeos meus.",
    ],
  },
];

export const ADULT_DECLARATION = "Declaro ser maior de 18 anos e responsável pelas informações desta ficha.";
export const GUARDIAN_DECLARATION = `Declaro ser pai, mãe ou responsável legal do(a) atleta menor de idade, autorizo a participação dele(a) nas atividades da ${ASSOC} e assumo a responsabilidade pelas informações e pelos aceites desta ficha.`;

/** Texto exato que vai para o hash de cada aceite. */
export function termText(kind: ConsentKind): string {
  if (kind === "maioridade") return ADULT_DECLARATION;
  if (kind === "responsavel_legal") return GUARDIAN_DECLARATION;
  const t = TERMS.find((x) => x.kind === kind);
  if (!t) throw new Error(`termo desconhecido: ${kind}`);
  return `${t.title}\n${t.paragraphs.join("\n")}`;
}

/** Triagem de saúde baseada no PAR-Q+ (as 8 perguntas da ficha do professor, texto igual). */
export const SCREENING_VERSION = "triagem-2026-11";
export const SCREENING_QUESTIONS = [
  "Algum médico já disse que você possui algum problema de coração ou pressão alta?",
  "Você sente dores no peito em repouso, nas atividades diárias ou durante a prática de exercícios?",
  "Você perdeu o equilíbrio devido a tonturas ou sofreu perda de consciência nos últimos 12 meses?",
  "Foi diagnosticado(a) com alguma outra condição crônica de saúde (ex.: diabetes, asma, epilepsia)?",
  "Atualmente toma algum medicamento de uso contínuo prescrito para condição crônica de saúde?",
  "Possui algum problema ósseo, articular ou muscular (joelho, ombro, coluna, tornozelo) que possa agravar com a prática do voleibol?",
  "Algum médico já recomendou que você só praticasse atividades físicas sob supervisão médica?",
  "Possui alergia a algum medicamento?",
] as const;
export const PREGNANCY_QUESTION = "Está grávida no momento? (responda só se for o caso)";
