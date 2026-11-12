/**
 * Anamnese 360° (Prof. Fagner, nov/2026). As perguntas ficam aqui, com versão: o mesmo arquivo monta o
 * formulário do atleta, confere as respostas no servidor e mostra tudo para a comissão. Mudou pergunta,
 * suba a versão; as respostas antigas continuam valendo (cada uma guarda a versão em que foi respondida).
 * Doenças, remédios e alergias NÃO entram aqui: ficam só na triagem de saúde da ficha.
 */
export const ANAMNESE_VERSION = "anamnese-2026-11";

type Opt = [value: string, label: string];
type Base = { key: string; label: string; required?: boolean; hint?: string };
export type Field =
  | (Base & { type: "single"; options: Opt[] })
  | (Base & { type: "multi"; options: Opt[] })
  | (Base & { type: "number"; unit?: string; min: number; max: number; step?: number })
  | (Base & { type: "text" | "textarea"; placeholder?: string })
  | (Base & { type: "scale"; min: number; max: number; ends?: [string, string] })
  | (Base & { type: "time" })
  | (Base & { type: "activities" | "surgeries" | "injuries" | "pains" });

export type Section = { id: string; title: string; hint?: string; fields: Field[]; /** entra na reavaliação resumida */ resumida: boolean };

const SCALE_1_5 = { type: "scale" as const, min: 1, max: 5 };

export const SECTIONS: Section[] = [
  {
    id: "identificacao",
    title: "Sobre você",
    resumida: false,
    fields: [
      { key: "sexo", label: "Sexo", type: "single", required: true, options: [["F", "Feminino"], ["M", "Masculino"]] },
      { key: "peso", label: "Peso", type: "number", unit: "kg", min: 30, max: 250, step: 0.1, required: true, hint: "Pode ser aproximado. O oficial é medido na avaliação." },
      { key: "estatura", label: "Altura", type: "number", unit: "cm", min: 120, max: 230, required: true },
      { key: "mao", label: "Mão dominante", type: "single", required: true, options: [["destra", "Destra"], ["canhota", "Canhota"], ["ambidestra", "Ambidestra"]] },
      { key: "pe", label: "Pé de impulsão no ataque", type: "single", required: true, options: [["direito", "Direito"], ["esquerdo", "Esquerdo"], ["nao_sei", "Não sei"]] },
    ],
  },
  {
    id: "perfil",
    title: "Seu vôlei",
    resumida: false,
    fields: [
      {
        key: "posicoes", label: "Posição em que costuma jogar", type: "multi", required: true,
        options: [["levantador", "Levantador(a)"], ["ponteiro", "Ponteiro(a)"], ["central", "Central"], ["oposto", "Oposto(a)"], ["libero", "Líbero"], ["todas", "Jogo em todas"], ["sem_fixa", "Sem posição fixa"], ["aprendendo", "Não sei / aprendendo"]],
      },
      { key: "anos_pratica", label: "Há quantos anos joga vôlei", type: "number", unit: "anos", min: 0, max: 60, required: true },
      { key: "onde_jogou", label: "Onde já jogou", type: "text", placeholder: "escola, clube, projeto social, equipe amadora" },
      { key: "nivel", label: "Nível de experiência", type: "single", required: true, options: [["lazer", "Lazer"], ["amador", "Amador"], ["regional", "Campeonatos regionais"], ["federado", "Federado"]] },
      { key: "competicoes", label: "Competições nos últimos 2 anos", type: "textarea", placeholder: "nome, ano e nível" },
      { key: "como_conheceu", label: "Como conheceu o Titans", type: "single", required: true, options: [["instagram", "Instagram"], ["amigo", "Indicação de amigo"], ["escola", "Escola / ETEC"], ["evento", "Evento / torneio"], ["outro", "Outro"]] },
    ],
  },
  {
    id: "rotina",
    title: "Disponibilidade e rotina",
    resumida: true,
    fields: [
      {
        key: "dias", label: "Dias e períodos em que pode treinar no Titans", type: "multi", required: true,
        hint: "Marque todos os possíveis, não só os que vai hoje.",
        options: [["seg", "Seg (noite)"], ["ter", "Ter (noite)"], ["qua", "Qua (noite)"], ["qui", "Qui (noite)"], ["sex", "Sex (noite)"], ["sab_manha", "Sáb (manhã)"], ["sab_tarde", "Sáb (tarde)"]],
      },
      { key: "fim_semana", label: "Pode jogar e ir a campeonatos no fim de semana?", type: "single", required: true, options: [["sim", "Sim"], ["nao", "Não"], ["as_vezes", "Às vezes"]] },
      { key: "atividades", label: "Faz outra atividade física fora do vôlei?", type: "activities" },
    ],
  },
  {
    id: "saude",
    title: "Saúde complementar",
    hint: "Doenças, remédios e alergias você já respondeu na ficha. Aqui é só o resto.",
    resumida: true,
    fields: [
      { key: "suplementos", label: "Suplementos que usa", type: "text", placeholder: "ex.: whey, creatina, vitamina D" },
      { key: "oculos", label: "Usa óculos ou lentes?", type: "single", required: true, options: [["nao", "Não"], ["oculos", "Óculos"], ["lentes", "Lentes"]] },
      { key: "tabagismo", label: "Fuma?", type: "single", required: true, options: [["nao", "Não fumo"], ["fuma", "Fumo"], ["ex", "Ex-fumante"]] },
      { key: "alcool", label: "Bebida alcoólica", type: "single", required: true, options: [["nao", "Não bebo"], ["ocasional", "Ocasional"], ["semanal", "Toda semana"], ["frequente", "Frequente"]] },
    ],
  },
  {
    id: "lesoes",
    title: "Cirurgias e lesões",
    hint: "Lesão antiga é o maior sinal de risco de lesão nova. Conte tudo, sem medo.",
    resumida: true,
    fields: [
      { key: "lesoes", label: "Lesões no esporte", type: "injuries" },
      { key: "cirurgias", label: "Cirurgias", type: "surgeries" },
    ],
  },
  {
    id: "dores",
    title: "Dores ao jogar ou treinar",
    hint: "Toque onde dói hoje. 0 é sem dor, 10 é dor máxima.",
    resumida: true,
    fields: [{ key: "dores", label: "Mapa de dores", type: "pains" }],
  },
  {
    id: "habitos",
    title: "Hábitos e recuperação",
    resumida: true,
    fields: [
      { key: "sono_horas", label: "Horas de sono por noite", type: "number", unit: "h", min: 0, max: 14, step: 0.5, required: true },
      { key: "dorme_as", label: "Costuma dormir às", type: "time" },
      { key: "sono_qualidade", label: "Seu sono", type: "single", required: true, options: [["ruim", "Ruim / acordo muito"], ["regular", "Regular"], ["bom", "Bom / acordo descansado"]] },
      { key: "refeicoes", label: "Refeições por dia", type: "number", min: 1, max: 10, required: true },
      { key: "alimentacao", label: "Sua alimentação", type: "single", required: true, options: [["irregular", "Irregular"], ["equilibrada", "Equilibrada"], ["nutri", "Acompanhada por nutri"]] },
      { key: "antes_treino", label: "Come algo até 2 horas antes do treino?", type: "single", required: true, options: [["sempre", "Sempre"], ["as_vezes", "Às vezes"], ["nunca", "Nunca"]] },
      { key: "agua_litros", label: "Água por dia", type: "number", unit: "litros", min: 0, max: 10, step: 0.5, required: true },
      { key: "trabalho_horas", label: "Horas de trabalho ou estudo por dia", type: "number", unit: "h", min: 0, max: 18, required: true },
      { key: "trabalho_tipo", label: "No trabalho/estudo você fica", type: "single", required: true, options: [["sentado", "Sentado"], ["em_pe", "Em pé"], ["fisico", "Trabalho físico"], ["turnos", "Turnos"]] },
      { ...SCALE_1_5, key: "estresse", label: "Estresse na última semana", required: true, ends: ["Tranquilo", "Muito estressado"] },
    ],
  },
  {
    id: "tecnica",
    title: "Como você se vê em quadra",
    hint: "Responda sozinho, sem pedir ajuda. Não tem resposta certa.",
    resumida: true,
    fields: [
      { ...SCALE_1_5, key: "tec_saque", label: "Saque", required: true, ends: ["Muita dificuldade", "Domino bem"] },
      { ...SCALE_1_5, key: "tec_recepcao", label: "Recepção (passe)", required: true, ends: ["Muita dificuldade", "Domino bem"] },
      { ...SCALE_1_5, key: "tec_levantamento", label: "Toque / levantamento", required: true, ends: ["Muita dificuldade", "Domino bem"] },
      { ...SCALE_1_5, key: "tec_ataque", label: "Ataque", required: true, ends: ["Muita dificuldade", "Domino bem"] },
      { ...SCALE_1_5, key: "tec_bloqueio", label: "Bloqueio", required: true, ends: ["Muita dificuldade", "Domino bem"] },
      { ...SCALE_1_5, key: "tec_defesa", label: "Defesa", required: true, ends: ["Muita dificuldade", "Domino bem"] },
      { key: "dificuldade", label: "Sua maior dificuldade técnica", type: "textarea", placeholder: "ex.: tempo de bola no ataque, rotação de ombro no saque" },
      { key: "sistemas", label: "Sistemas de jogo que você conhece", type: "multi", required: true, options: [["6x0", "6x0"], ["4x2", "4x2 simples"], ["4x2_inf", "4x2 com infiltração"], ["5x1", "5x1"], ["zero", "Preciso aprender do zero"]] },
      { key: "rodizio", label: "Rodízio e posições em quadra", type: "single", required: true, options: [["bem", "Conheço bem"], ["parte", "Em parte"], ["nao", "Não conheço"]] },
      { key: "regras", label: "Regras do vôlei", type: "single", required: true, options: [["bem", "Conheço bem"], ["parte", "Em parte"], ["nao", "Não conheço"]] },
      { key: "limitacoes_taticas", label: "Outras dificuldades de jogo", type: "text" },
    ],
  },
  {
    id: "objetivos",
    title: "Jeito de jogar e objetivos",
    resumida: true,
    fields: [
      { ...SCALE_1_5, key: "comp_motivacao", label: "Motivação para treinar", required: true, ends: ["Muito baixa", "Muito alta"] },
      { ...SCALE_1_5, key: "comp_confianca", label: "Confiança em jogo", required: true, ends: ["Muito baixa", "Muito alta"] },
      { ...SCALE_1_5, key: "comp_ansiedade", label: "Ansiedade em jogos", required: true, ends: ["Muito baixa", "Muito alta"] },
      { ...SCALE_1_5, key: "comp_equipe", label: "Trabalho em equipe", required: true, ends: ["Muito baixo", "Muito alto"] },
      { ...SCALE_1_5, key: "comp_erro", label: "Depois de errar, eu me recupero rápido", required: true, ends: ["Quase nunca", "Sempre"] },
      { key: "orientacao", label: "Como prefere receber orientação", type: "multi", required: true, options: [["individual", "Individualmente"], ["grupo", "Em grupo"], ["pratica", "Demonstração prática"], ["video", "Por vídeo"]] },
      { key: "porque", label: "Por que joga vôlei", type: "multi", required: true, options: [["saude", "Saúde e condicionamento"], ["competir", "Competir"], ["amigos", "Fazer amigos"], ["evoluir", "Evoluir tecnicamente"], ["lazer", "Lazer e diversão"], ["outro", "Outro"]] },
      { key: "campeonatos", label: "Tem interesse em campeonatos e amistosos pelo Titans?", type: "single", required: true, options: [["sim", "Sim"], ["nao", "Não"], ["talvez", "Talvez"]] },
      { key: "meta", label: "Sua principal meta para os próximos 3 a 6 meses", type: "textarea", required: true, placeholder: "ex.: melhorar a recepção, jogar um campeonato" },
      { key: "espera", label: "O que espera do Titans e dos treinos", type: "textarea" },
      { key: "equipamentos", label: "Equipamentos que usa", type: "multi", required: true, options: [["joelheira", "Joelheira"], ["tornozeleira", "Tornozeleira"], ["munhequeira", "Munhequeira"], ["tenis", "Tênis próprio para vôlei"], ["nenhum", "Nenhum"]] },
    ],
  },
];

export const INJURY_TYPES: Opt[] = [
  ["tornozelo", "Entorse de tornozelo"],
  ["joelho", "Lesão de joelho (ligamento ou menisco)"],
  ["tendinite_patelar", "Tendinite patelar"],
  ["ombro", "Lesão ou luxação de ombro"],
  ["lombar", "Lombalgia / hérnia de disco"],
  ["fratura", "Fratura"],
  ["outra", "Outra"],
];
export const TREATMENTS: Opt[] = [["fisio", "Fisio"], ["cirurgia", "Cirurgia"], ["repouso", "Repouso"]];
export const PAIN_REGIONS: Opt[] = [
  ["ombro", "Ombro"], ["cotovelo", "Cotovelo"], ["punho", "Punho / mão"], ["cervical", "Coluna cervical"], ["lombar", "Coluna lombar"],
  ["quadril", "Quadril"], ["joelho", "Joelho"], ["panturrilha", "Panturrilha / Aquiles"], ["tornozelo", "Tornozelo / pé"], ["outra", "Outra"],
];
export const PAIN_SIDES: Opt[] = [["esquerdo", "Esquerdo"], ["direito", "Direito"], ["ambos", "Ambos"]];
export const PAIN_WHEN: Opt[] = [["durante", "Durante"], ["apos", "Depois"], ["sempre", "Sempre"]];
export const INTENSITIES: Opt[] = [["leve", "Leve"], ["moderada", "Moderada"], ["intensa", "Intensa"]];

export type Injury = { teve: boolean; ano?: string; tratamento?: string[]; ainda?: boolean; nome?: string };
export type Pain = { regiao: string; lado: string; nota: number; quando: string };
export type Pains = { nenhuma: boolean; itens: Pain[]; detalhe?: string };
export type Activity = { modalidade: string; vezes: string; minutos: string; intensidade: string };
export type Surgery = { tipo: string; ano: string; restricao: string };
export type Answers = Record<string, unknown>;

/** Seções de uma anamnese: completa (1ª vez) ou resumida (reavaliação, já preenchida com a anterior). */
export function sectionsFor(kind: "completa" | "resumida") {
  return kind === "completa" ? SECTIONS : SECTIONS.filter((s) => s.resumida);
}

function filled(f: Field, v: unknown): boolean {
  if (f.type === "multi") return Array.isArray(v) && v.length > 0;
  if (f.type === "number" || f.type === "scale") return typeof v === "number" && Number.isFinite(v);
  return typeof v === "string" ? v.trim() !== "" : v !== undefined && v !== null;
}

/** Confere uma seção (no envio, todas). Devolve a primeira coisa que falta, ou null. */
export function checkSection(s: Section, a: Answers): string | null {
  for (const f of s.fields) {
    const v = a[f.key];
    if (f.required && !filled(f, v)) return `Responda: ${f.label}.`;
    if (f.type === "number" && typeof v === "number" && (v < f.min || v > f.max)) return `${f.label}: use um valor entre ${f.min} e ${f.max}.`;
    if (f.type === "pains") {
      const p = v as Pains | undefined;
      if (!p || (!p.nenhuma && (!p.itens || p.itens.length === 0))) return "No mapa de dores, marque onde dói ou toque em \"Não sinto dor\".";
      for (const i of p.itens ?? []) if (!i.lado || !i.quando) return "Em cada dor, diga o lado e quando dói.";
    }
  }
  return null;
}

export type Alert = { level: "vermelho" | "amarelo" | "info"; text: string };

const REGION = Object.fromEntries(PAIN_REGIONS);
const INJURY = Object.fromEntries(INJURY_TYPES);

/**
 * Sinais de alerta da comissão (Guia de Aplicação da Anamnese). Orientações práticas de treino,
 * não diagnóstico médico.
 */
export function computeAlerts(a: Answers | null, screening: { any_yes: boolean; certificate_status: string; valid: boolean } | null): Alert[] {
  const out: Alert[] = [];
  if (screening && screening.any_yes && screening.certificate_status === "pendente") {
    out.push({ level: "vermelho", text: "Triagem com SIM e atestado pendente: sem testes físicos até entregar." });
  }
  if (!screening || !screening.valid) out.push({ level: "amarelo", text: "Ficha e triagem de saúde em falta ou vencidas." });
  if (!a) return out;

  const pains = (a.dores as Pains | undefined)?.itens ?? [];
  for (const p of pains) {
    const where = `${REGION[p.regiao] ?? p.regiao}${p.lado ? ` (${p.lado})` : ""}`;
    if (p.nota >= 7 || p.quando === "sempre") out.push({ level: "vermelho", text: `Dor ${p.nota}/10 em ${where}${p.quando === "sempre" ? ", o tempo todo" : ""}: suspender a região e orientar médico ou fisio.` });
    else if (p.nota >= 4) out.push({ level: "amarelo", text: `Dor ${p.nota}/10 em ${where}: adaptar o treino e pular o teste da região.` });
  }
  const injuries = (a.lesoes as Record<string, Injury> | undefined) ?? {};
  for (const [k, i] of Object.entries(injuries)) {
    if (i?.teve && i.ainda) out.push({ level: "amarelo", text: `Ainda sente: ${k === "outra" && i.nome ? i.nome : INJURY[k] ?? k}. Teste adaptado e trabalho preventivo.` });
  }
  for (const s of (a.cirurgias as Surgery[] | undefined) ?? []) {
    if (s.restricao?.trim()) out.push({ level: "info", text: `Cirurgia (${s.tipo}${s.ano ? `, ${s.ano}` : ""}) com restrição: ${s.restricao}` });
  }
  if (typeof a.sono_horas === "number" && a.sono_horas < 6) out.push({ level: "amarelo", text: `Dorme ${String(a.sono_horas).replace(".", ",")} h: evitar alta intensidade e conversar.` });
  if (typeof a.estresse === "number" && a.estresse >= 4) out.push({ level: "amarelo", text: `Estresse ${a.estresse}/5 na última semana: evitar alta intensidade e conversar.` });
  if (a.antes_treino === "nunca") out.push({ level: "info", text: "Treina sem comer: orientar um lanche leve até 2 h antes." });
  return out;
}

/** Texto curto de uma resposta para a comissão ler. */
export function displayValue(f: Field, v: unknown): string {
  if (v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0)) return "-";
  if (f.type === "single") return f.options.find(([k]) => k === v)?.[1] ?? String(v);
  if (f.type === "multi") return (v as string[]).map((x) => f.options.find(([k]) => k === x)?.[1] ?? x).join(", ");
  if (f.type === "number") return `${String(v).replace(".", ",")}${f.unit ? ` ${f.unit}` : ""}`;
  if (f.type === "scale") return `${v} de ${f.max}`;
  return String(v);
}
