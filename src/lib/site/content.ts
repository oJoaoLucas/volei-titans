import { CONTACT_EMAIL } from "@/lib/contact";

/**
 * Textos e dados fixos do site público. A fonte é o Instagram do time (carrossel "Quem somos" e
 * "Como ser um Titans"). Turmas, horários, fotos e posts vêm do banco; o resto mora aqui.
 */

const ADDRESS_LINE = "E.M.E.F. Profª Joel Job Fachini, Rua Arlindo Segato, 150, Jardim das Nações, Araras - SP";

export const SITE = {
  name: "Vôlei Titans Araras",
  legalName: "Associação Esportiva Titans Araras",
  url: "https://voleititansararas.com.br",
  instagram: "https://www.instagram.com/voleititansararas/",
  instagramHandle: "@voleititansararas",
  youtube: "https://www.youtube.com/@voleititansararas",
  email: CONTACT_EMAIL,
  whatsapp: { digits: "5519998990714", label: "(19) 99899-0714", contact: "Cláudia Blumer" },
  address: {
    place: "E.M.E.F. Profª Joel Job Fachini",
    street: "Rua Arlindo Segato, 150",
    district: "Jardim das Nações",
    city: "Araras - SP",
    cep: "13607-400",
  },
  // tem turma à tarde e à noite; o horário de cada uma aparece no quadro quando está cadastrado no painel
  trainingWindow: "à tarde ou à noite, conforme a turma",
  mapsLink: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS_LINE)}`,
  mapsEmbed: `https://www.google.com/maps?q=${encodeURIComponent(ADDRESS_LINE)}&output=embed`,
} as const;

/** Um único rótulo por intenção, em todo o site. */
export const CTA = {
  trial: { label: "Agendar aula experimental", href: "/inscricao?tipo=experimental" },
  whatsapp: { label: "Falar no WhatsApp" },
  // o Titans Teens não tem aula experimental: quem quer entrar deixa o nome na lista de espera
  waitlist: { label: "Entrar na lista de espera" },
} as const;

export function whatsappHref(message: string) {
  return `https://wa.me/${SITE.whatsapp.digits}?text=${encodeURIComponent(message)}`;
}

export const WHATSAPP_MESSAGES = {
  general: "Oi! Vi o site do Titans e quero saber mais sobre as turmas.",
  sponsor: "Oi! Vi o site do Titans e minha empresa quer saber como apoiar o time.",
  teens: "Oi! Vi o site do Titans e quero colocar um nome na lista de espera do Titans Teens.",
} as const;

export function trialHref(categoryId?: string) {
  return categoryId ? `${CTA.trial.href}&turma=${categoryId}` : CTA.trial.href;
}

export const ABOUT = {
  title: "Uma associação que leva o vôlei pra comunidade",
  paragraphs: [
    "O Vôlei Titans Araras nasceu da vontade de transformar a paixão pelo voleibol em esporte de verdade, com saúde e convivência no meio.",
    "Os treinos são abertos a homens e mulheres a partir de 18 anos, com professor especializado e acompanhamento técnico. Quem tem de 12 a 15 anos treina no Titans Teens.",
  ],
  quote: "Esporte que conecta pessoas e constrói histórias.",
  identity: [
    { term: "Missão", text: "Levar saúde e integração pra comunidade através do vôlei." },
    { term: "Visão", text: "Ser referência em esporte comunitário em Araras e região." },
    { term: "Valores", text: "Respeito, disciplina e espírito de equipe." },
  ],
} as const;

export const BENEFITS = [
  { key: "saude", title: "Saúde em movimento", text: "Mais energia e disposição pra rotina, com treino durante a semana e no sábado." },
  { key: "amizade", title: "Amizade de verdade", text: "O time continua junto fora da quadra. Tem resenha, apoio e gente torcendo por você." },
  { key: "evolucao", title: "Evolução no seu jogo", text: "Treino orientado, com correção de fundamento e acompanhamento técnico." },
  { key: "uniforme", title: "Uniforme oficial", text: "A camisa do Titans nos treinos, nos jogos e nos campeonatos." },
  { key: "competicao", title: "Competição o ano todo", text: "Amistosos, torneios e intercâmbios com times da região." },
  { key: "estrutura", title: "Estrutura pra treinar", text: "Quadra coberta, bolas e redes adequadas. É só chegar e jogar." },
] as const;

export const STEPS = [
  { title: "Escolha a turma", text: "Feminino ou masculino, 18+, 30+ ou Titans Teens. Veja acima os dias de cada uma." },
  { title: "Peça a aula experimental", text: "Deixe seu nome e WhatsApp. A equipe chama pra combinar o dia." },
  { title: "Venha treinar", text: "Venha de roupa de treino e tênis. Bola e rede ficam por nossa conta." },
] as const;

export const CONTACT = {
  title: "Fale com o Titans",
  intro: "Quer conhecer as turmas, marcar uma aula ou falar com a equipe? Escolha como entrar em contato.",
  signup: "Preencher ficha de inscrição",
  channels: [
    { key: "whatsapp", label: CTA.whatsapp.label, detail: `${SITE.whatsapp.label} · ${SITE.whatsapp.contact}`, href: whatsappHref(WHATSAPP_MESSAGES.general) },
    { key: "email", label: "Enviar um e-mail", detail: SITE.email, href: `mailto:${SITE.email}` },
    { key: "instagram", label: "Instagram", detail: SITE.instagramHandle, href: SITE.instagram },
    { key: "youtube", label: "YouTube", detail: "@voleititansararas", href: SITE.youtube },
  ],
} as const;

export const FAQ = [
  {
    q: "Preciso saber jogar?",
    a: "É importante já ter noções básicas de vôlei. Se faz tempo que você não joga, fala com a gente no WhatsApp. A equipe ajuda a escolher a turma.",
  },
  {
    q: "Qual a idade mínima?",
    a: "Nas turmas adultas, 18 anos. As turmas 30+ são para quem já fez 30. Jovens de 12 a 15 anos treinam no Titans Teens, que tem lista de espera.",
  },
  {
    q: "Onde e quando são os treinos?",
    a: `Na quadra coberta da ${SITE.address.place}, no ${SITE.address.district}. Cada turma tem seus dias: veja no quadro das turmas, mais acima.`,
  },
  {
    q: "Como funciona a aula experimental?",
    a: "Você deixa seu nome e WhatsApp, e a equipe entra em contato para combinar o dia e a turma. Não precisa preencher a ficha completa antes.",
  },
  { q: "Quanto custa?", a: "Existe uma mensalidade. O valor atual a equipe passa pelo WhatsApp." },
  { q: "Posso treinar em mais de uma turma?", a: "Pode. Na ficha de inscrição você marca todas as turmas em que quer treinar." },
  { q: "Tem uniforme?", a: "Tem, o uniforme oficial do Titans. Na ficha de inscrição você já informa o seu tamanho." },
] as const;

export const SPONSORS = [
  { name: "uPstore", file: "upstore" },
  { name: "Cold Gap e Carrier Transicold", file: "coldgap-carrier" },
  { name: "Jura Auto Center", file: "jura-auto-center" },
  { name: "Denner Seguros", file: "denner-seguros" },
  { name: "Cartucho & Cia", file: "cartucho-e-cia" },
  { name: "Marcenaria Moderna", file: "marcenaria-moderna" },
  { name: "Fia Depiladora", file: "fia-depiladora" },
  { name: "Nova Opção Locação de Equipamentos", file: "nova-opcao" },
  { name: "Michelle Paiva Podóloga", file: "michelle-paiva" },
  { name: "Perin Adesivos", file: "perin-adesivos" },
  { name: "Larissa Mercatelli Body Coach", file: "larissa-mercatelli" },
  { name: "Juliana Rodrigues de Camargo Psicologia", file: "juliana-rodrigues-de-camargo" },
  // entrou na arte "Quem joga com a gente está na camisa" do Instagram, em 19/11/2026
  { name: "Prisma Frame", file: "prisma-frame" },
] as const;

/** Fotos fixas da landing (tiradas do Instagram do time). A galeria completa vem do banco. */
export const PHOTOS = {
  hero: { src: "/site/hero-ataque-v2.webp", width: 1200, height: 1600, alt: "Atleta do Titans atacando na rede durante um jogo do feminino" },
  // trocada em 02/12/2026 por escolha do João (a das mãos juntas era escura e de baixa resolução)
  hands: { src: "/site/quem-somos-femininos.webp", width: 1600, height: 1200, alt: "Os dois times femininos do Titans reunidos na quadra" },
  court: { src: "/site/quadra-joel-job.webp", width: 1056, height: 694, alt: "Quadra coberta da E.M.E.F. Profª Joel Job Fachini, onde o Titans treina" },
  teamWomen: { src: "/site/time-feminino-v2.webp", width: 1284, height: 1600, alt: "Time feminino do Titans posando com a bandeira do time" },
  teamMen: { src: "/site/time-masculino-bandeira.webp", width: 1200, height: 1600, alt: "Time masculino do Titans posado com a bandeira do time" },
  trophyTeam: { src: "/site/trofeu-equipe-v2.webp", width: 1200, height: 1600, alt: "Feminino do Titans reunido depois da vitória sobre a MANDIC" },
} as const;

/** Mosaico da landing enquanto ninguém marcou destaques na galeria do painel. */
export const FALLBACK_MOSAIC = [
  { src: "/site/feminino-02.webp", width: 1050, height: 1400, alt: "Atleta do Titans no saque" },
  { src: "/site/trofeu-01.webp", width: 1050, height: 1400, alt: "Ataque do Titans na final contra a MANDIC" },
  { src: "/site/feminino-03.webp", width: 1050, height: 1400, alt: "Atletas do Titans se cumprimentando na quadra" },
  { src: "/site/trofeu-12.webp", width: 1050, height: 1400, alt: "Duas atletas do Titans se abraçando depois do jogo" },
  { src: "/site/feminino-07.webp", width: 1050, height: 1400, alt: "Bloqueio duplo do Titans na rede" },
  { src: "/site/trofeu-06.webp", width: 1050, height: 1400, alt: "Levantamento do Titans durante a partida" },
] as const;

/** Coleções públicas usam as etiquetas já existentes no painel, sem criar álbuns no banco. */
export const GALLERY_COLLECTIONS = {
  feminino: { label: "Feminino", description: "Registros do feminino do Vôlei Titans Araras." },
  masculino: { label: "Masculino", description: "Registros do masculino do Vôlei Titans Araras." },
  jogos: { label: "Jogos", description: "O Titans em quadra: fotos de jogos e campeonatos." },
  treinos: { label: "Treinos", description: "Fotos dos treinos do Vôlei Titans Araras." },
} as const;
