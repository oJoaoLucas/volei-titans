# Plano: Ficha Técnica do atleta

Escrito em 18/10/2026. Só planejamento: nada de código, migration ou deploy até o João dar ok.

---

## 0. O que muda tudo (leia primeiro)

1. **Atleta não tem login.** O painel é uma senha única (`ADMIN_PASSWORD_HASH`) e um cookie JWT com `actorName = "admin"`. Não existe Supabase Auth. Então "atleta vê só a própria ficha" não dá pra fazer com RLS hoje: falta a atleta como usuária. Ver pergunta 1.
2. **Comissão e admin são a mesma pessoa pro sistema.** Quem entra no painel vê e mexe em tudo. "Comissão edita, admin edita" já é verdade; separar os dois exige login por pessoa. Ver pergunta 3.
3. **O padrão de segurança do banco fica igual:** RLS ligado e **nenhuma** policy; todo acesso pelo servidor com a service_role (`src/lib/data/*`, `import "server-only"`). A ficha segue isso.
4. **Não tem lib de gráfico.** O único gráfico é o `Donut.tsx`, SVG feito à mão. Radar e linha também saem em SVG, sem pacote novo.

---

## 1. Referências (o que li e o que vale)

Li o README dos 5 e os arquivos de modelo abaixo. Não rodei nenhum, não vi as telas além das imagens citadas no README.

| Repo (licença) | Li | Vale aproveitar | Não serve pro vôlei |
|---|---|---|---|
| **wger** (AGPL) | README, `measurements/models/{category,measurement}.py`, `gym/models/admin_user_note.py` | Medida = categoria + valor + data, com índice `(categoria, -data)` pra série no tempo. Nota da equipe sobre o membro (autor, membro, data) = nosso "avaliador + observações". | É musculação e nutrição. Só conceito (AGPL). |
| **openathlete** (AGPL) | README, `athlete.prisma`, `metric.prisma`, `record.prisma`, `feedback.prisma` | `AthleteMetric(athlete, type, date, value, notes)` com unique `(athlete, type, date)` e índices `(athlete, type)` / `(athlete, date)`: exatamente o desenho de série temporal. `CoachAthlete` liga técnico ↔ atleta pra controlar acesso. | Endurance (GPS, zonas de FC, carga), Prisma, IA. Só conceito (AGPL). |
| **AthleteLoadMonitor** (MIT) | README, `model/{player,team}.py`, `constants/roles.py` | Lista do time com um indicador por jogador, gráfico de detalhe de um parâmetro no tempo, `position` no jogador, papéis admin/clube/treinador. | Dados de sensor e previsão de RPE com ML; Vue + Mongo. |
| **lyftr** (MIT) | README, `backend/models/models.go` (parte) | "Gym mode": tela cheia, um item por vez, mobile first. Inspira o preenchimento rápido no treino. Gráfico de progressão por exercício. | Modelo de séries e cargas; Go + SQLite. |
| **openGym** (AGPL) | README, `docs/dev/FATIGUE_SETS_MODEL.md`, cabeçalho de `workout-model.js` | Mapa visual de estado por grupo muscular (vira o radar por fundamento). PWA instalável. | Não tem banco: estado local em JS. Modelo de fadiga não se aplica. Só conceito (AGPL). |

Não consegui: o openGym não tem schema de banco pra ler (é store no navegador); do AthleteLoadMonitor não li o wiki técnico.

---

## 2. Como o cadastro está hoje e onde a aba entra

- Lista: `src/app/admin/(protected)/atletas/page.tsx`. Detalhe: `atletas/[id]/page.tsx`, uma página que rola, montada com `Panel` (Emergência, Saúde, Dados pessoais, Frequência, Mensalidade, Excluir). **Não tem abas** nem componente de abas em `components/ui`.
- Dados: `src/lib/data/athletes.ts` (`getAthlete`). Tabela `athletes` **não tem posição**.
- Já existe a ideia de "técnico" = atleta da turma **Comissão Técnica** (`trainings.coach_athlete_id`, migration 0010). Dá pra reusar pro avaliador.

**Encaixe proposto:** abas por endereço, em cima do detalhe:

```
/admin/atletas/[id]           → aba "Cadastro" (a página de hoje, sem mudar nada)
/admin/atletas/[id]/ficha     → aba "Ficha técnica"
/admin/atletas/[id]/ficha/nova
/admin/atletas/[id]/ficha/[avaliacaoId]/editar
/admin/ficha                  → visão do time (item novo no menu)
```

Aba por endereço (e não por estado no cliente) porque: dá pra mandar o link, o botão voltar funciona, e a página de cadastro não carrega os gráficos.

---

## 3. Schema proposto (sem SQL)

**Catálogo de fundamentos e critérios fica no código** (`src/lib/ficha/fundamentos.ts`), igual ao `GALLERY_TAGS`. Cada critério tem uma chave fixa (`saque.regularidade`). Mudar o texto não quebra o histórico; critério aposentado sai do formulário mas continua nos dados antigos.

| Fundamento | Critérios (2 a 3) |
|---|---|
| Saque | regularidade (acerto), dificuldade (força/flutuante), direção |
| Recepção | precisão na zona de levantamento, deslocamento e leitura |
| Passe / levantamento | precisão, técnica do toque, decisão (pra quem levantar) |
| Ataque | técnica (passada e braço), variação de golpes, leitura do bloqueio |
| Bloqueio | tempo de salto, posição das mãos, deslocamento lateral |
| Defesa | base e postura, leitura do atacante, cobertura |
| Tático / posicionamento | rodízio e posição em quadra, comunicação, leitura de jogo |

Os critérios são sugestão minha; a comissão revisa antes de codar.

**Tabelas novas**

`athletes` (coluna nova)
| coluna | tipo | obs |
|---|---|---|
| `position` | text, nulo | `levantador`, `oposto`, `ponteiro`, `central`, `libero`, `universal`. Posição principal de hoje. |

`athlete_evaluations` (uma avaliação = um dia)
| coluna | tipo | obs |
|---|---|---|
| `id` | uuid pk | |
| `athlete_id` | uuid → `athletes.id`, **on delete cascade** | excluir atleta apaga a ficha (o painel já promete "apaga de vez") |
| `evaluated_on` | date | default = `todayInSaoPaulo()` no servidor |
| `evaluator_athlete_id` | uuid → `athletes.id`, on delete set null | pessoa da Comissão Técnica, igual ao `coach_athlete_id` |
| `evaluator_name` | text | cópia do nome na hora (se o avaliador for excluído, o nome fica) |
| `position` | text, nulo | posição **naquela avaliação** (pode mudar com o tempo) |
| `notes` | text, nulo | observações; limite de tamanho no zod |
| `created_at`, `updated_at` | timestamptz | |

Índice: `(athlete_id, evaluated_on desc)`.

`athlete_evaluation_scores` (uma nota por critério)
| coluna | tipo | obs |
|---|---|---|
| `evaluation_id` | uuid → `athlete_evaluations.id`, on delete cascade | |
| `criterion_key` | text | ex.: `ataque.leitura_bloqueio` (validado no zod contra o catálogo) |
| `score` | smallint, check 0 a 10 | |
| pk | `(evaluation_id, criterion_key)` | |

Critério sem nota = linha não existe ("não avaliado"), que é diferente de nota 0.

**Não guardo** nota de fundamento nem nota geral: são calculadas (seção 5). Com ~100 atletas e uma avaliação por mês, é pouca linha; não precisa cache.

---

## 4. Acesso, RLS e LGPD

**RLS:** ligado nas duas tabelas novas, **nenhuma policy** (padrão da 0001). A chave anon não lê nada. Leitura e escrita só por `src/lib/data/ficha.ts` com `supabaseAdmin`.

**Quem vê o quê (v1):**
- Painel logado (comissão/admin): vê e edita todas as fichas, o ranking e a média do time.
- Atleta: **não acessa** na v1, porque não tem login. Se a comissão quiser mostrar, mostra no celular ou exporta o PDF da própria atleta (só a ficha dela, sem ranking).
- Se um dia a atleta tiver login (pergunta 1), aí entra policy de verdade: `select` só onde `athlete_id` = atleta logada, e ela nunca vê o ranking com nome das outras, só "sua nota × média do grupo".

**Regras do código (iguais às do resto do painel):**
- Toda server action começa com `requireSession()`, grava `logAction` (`avaliacao_criada`, `avaliacao_editada`, `avaliacao_excluida`) e termina com `revalidatePath`.
- Excluir avaliação usa `ConfirmButton`.
- Nada em `(site)`, `/inscricao`, `sitemap`, `robots` ou API pública. As rotas novas ficam todas sob `/admin`, já protegidas pelo `proxy.ts`.

**LGPD:**
- Nota técnica é dado pessoal (não é "sensível" pela lei, a menos que tenha saúde), mas vamos tratar com o mesmo cuidado.
- Observações **não** são lugar de lesão ou doença: o formulário avisa e manda pro painel Saúde.
- A `/privacidade` diz "Outros atletas não veem seus dados": por isso o ranking fica só no painel. Precisa acrescentar "avaliações técnicas de desempenho" em "Que dados guardamos" antes de publicar.
- Pedido de cópia (direito de acesso) → o PDF da ficha resolve.

---

## 5. Cálculo das notas

- **Nota do fundamento** = média das notas dos critérios avaliados daquele fundamento. Critério sem nota fica fora da conta. Nenhum critério avaliado → fundamento "sem nota" (não vira 0).
- **Nota geral** = média simples das notas dos fundamentos que têm nota. Uma casa decimal (7,4).
  - Líbero não saca, ataca nem bloqueia: esses fundamentos ficam sem nota e saem da conta sozinhos. Peso por posição fica pra depois (pergunta 2).
- **Variação** = nota desta avaliação − nota da avaliação anterior da mesma atleta, por fundamento e na geral. Mostra `+0,8` / `−0,5` / `=`; se um dos lados não tem nota, mostra "-".
- **Comparar dois meses** = pega a **última** avaliação de cada mês escolhido e faz a mesma conta.
- **Média do grupo** = para cada atleta **ativa** (filtro por turma opcional), pega a última avaliação dos últimos 90 dias; média por fundamento. Quem não tem avaliação nesse período fica fora e a tela diz "média de 14 atletas".
- **Ranking por fundamento** = mesma base da média, ordenado; empate mostra a mesma posição.

Tudo isso em funções puras de TypeScript (`src/lib/ficha/calculo.ts`), sem banco, fáceis de testar.

---

## 6. Telas (mobile first)

Base de fonte é 18px, então `sm` = 720px e `md` = 864px. Tudo abaixo é pensado pra 375px.

**Aba Ficha técnica** (`/admin/atletas/[id]/ficha`)
```
[< Voltar]  Maria Silva            (foto)
[ Cadastro | Ficha técnica ]

┌ Última avaliação · 12/10/2026 · por Carla ───┐
│  NOTA GERAL  7,4   (+0,6 desde 14/09)        │
│  Ponteira                                    │
│        (radar: hoje em dourado,              │
│         anterior em linha tracejada)         │
│  Saque 7,0 +1,0 │ Recepção 6,5 =            │
│  Levant. 6,0 −0,5 │ Ataque 8,5 +1,5 ...      │
│  [ + Nova avaliação ]                        │
└──────────────────────────────────────────────┘
┌ Evolução ────────────────────────────────────┐
│ [Geral ▾]  (troca o fundamento)              │
│   linha por mês, ponto em cada avaliação     │
└──────────────────────────────────────────────┘
┌ Comparar meses ──────────────────────────────┐
│ [Ago/2026 ▾]  ×  [Out/2026 ▾]                │
│ Saque     5,5 → 7,0   +1,5                   │
│ ...                                          │
└──────────────────────────────────────────────┘
┌ Histórico ───────────────────────────────────┐
│ 12/10  7,4  Carla      [Ver] [Editar]        │
│ 14/09  6,8  Carla                            │
└──────────────────────────────────────────────┘
```
Sem avaliação: um cartão só, "Ainda não tem avaliação" + botão.

**Nova avaliação** (`/ficha/nova`): feita pra preencher na beira da quadra.
```
Data [12/10/2026]  Avaliador [Carla ▾]  Posição [Ponteira ▾]

▸ SAQUE                          7,0
  Regularidade   0 1 2 3 4 5 6 [7] 8 9 10
  Dificuldade    ...             (pílulas grandes, rolam se não couber)
  Direção        ...   [pular]
▸ RECEPÇÃO ...
  (um fundamento por bloco, recolhe depois de preenchido)

Observações [.................]  (não anote lesão aqui)

[ Salvar avaliação ]   ← fixo no rodapé
```
O que deixa rápido:
- **Já vem preenchida com as notas da avaliação anterior.** A comissão só mexe no que mudou.
- Um toque por critério; a nota do fundamento e a geral atualizam na hora.
- Legenda curta das faixas (0-3 começando, 4-6 em evolução, 7-8 bom, 9-10 referência) pra avaliadores diferentes darem nota parecida.
- Salva uma vez só no fim (server action); se a internet cair, o rascunho fica no `localStorage` do celular.

**Visão do time** (`/admin/ficha`, item novo no menu, ícone Phosphor `ChartPolar` ou `Target`)
```
[Turma ▾]  [Fundamento: Ataque ▾]
Média do grupo: 6,7 (14 atletas, últimos 90 dias)

 1  Ana        8,5  ▲
 2  Maria      8,5  ▲
 3  Júlia      7,0  =
 ...
Sem avaliação recente: Bia, Carol  [Avaliar]
```
E na aba da atleta, o radar ganha uma terceira camada opcional: "média do grupo".

**Depois (etapa 8):** "Avaliar a turma": escolhe a turma, abre uma atleta por vez, "Salvar e próxima" (ideia do gym mode do lyftr).

---

## 7. Gráficos

Sem lib nova. Dois componentes em SVG no mesmo jeito do `Donut.tsx`:
- `RadarChart`: 7 eixos, escala 0-10, até 3 camadas (atual, anterior, média do grupo). Componente de servidor, sem JS no navegador.
- `LineChart`: linha por fundamento ao longo dos meses, pontos com a nota escrita (não depende de passar o mouse, que no celular não existe).

Cores pelos tokens do tema: azul = atual, cinza tracejado = anterior, dourado escuro (`gold-text`) = média do time. O dourado claro não tem contraste suficiente sobre o branco. Se um dia precisar de zoom ou tooltip complexo, aí avaliar Recharts; hoje não compensa o peso.

---

## 8. Etapas (em ordem)

| # | Etapa | Tamanho | Risco |
|---|---|---|---|
| 1 | Migration 0014: `athletes.position` + 2 tabelas + RLS sem policy | P | Banco é o de produção e migration é aplicada à mão. Só com ok do João. |
| 2 | Catálogo (`fundamentos.ts`), cálculo (`calculo.ts`), zod e `data/ficha.ts` | P | Escolha dos critérios: depois de ter dado, trocar chave dá trabalho. Fechar com a comissão antes. |
| 3 | Abas no detalhe da atleta + aba Ficha com última avaliação e histórico (sem gráfico) | M | Não quebrar a página de cadastro que já funciona. |
| 4 | Formulário nova/editar, já preenchido com a anterior, rascunho local | M | Conforto no celular de verdade; precisa testar logado no painel (ainda não foi feito com o painel todo). |
| 5 | Radar e linha em SVG | M | Legibilidade em 375px e no tema escuro. |
| 6 | Variação e "comparar dois meses" | P | Mês sem avaliação: mensagem clara, sem gráfico vazio. |
| 7 | Visão do time (ranking + média) + item no menu | M | Ranking expõe nome: confirmar que fica só no painel. |
| 8 | Extras: PDF da ficha, "avaliar a turma", posição na lista de atletas, texto da `/privacidade` | P cada | O texto da privacidade tem que entrar antes de publicar. |

Testes: como não tem banco de teste, criar avaliações de teste numa atleta e apagar no fim. Cálculo testado com funções puras.

---

## 9. Perguntas em aberto

1. **A atleta precisa ver a própria ficha agora?** Hoje ela não tem login.
   - (a) Só a comissão vê; mostra no celular ou manda o PDF. *(recomendo pra v1)*
   - (b) Link privado com prazo de validade, só leitura, mandado no WhatsApp. M.
   - (c) Login de atleta com Supabase Auth (link por e-mail). G, e mexe na segurança do sistema todo.
2. **Nota geral é média simples ou com peso por posição?** Recomendo média simples, ignorando o que "não se aplica" (líbero sem saque/ataque/bloqueio). Peso por posição pode vir depois sem mudar o banco.
3. **Todo mundo da comissão pode usar a mesma senha do painel?** Se sim, o plano fica como está. Se precisa de login por pessoa (ex.: técnico avalia mas não vê mensalidade), isso é um projeto à parte, G. Já está na lista como "Lote 5: login por pessoa com nome e papel"; se ele vier antes, o `actorName` passa a ser o avaliador de verdade e o campo "Avaliador" se preenche sozinho.

---

## 10. Medidas físicas (acrescentado em 18/10/2026)

Pedido do João: peso, % de gordura etc. na ficha. Referências só de conceito: wger (peso, gordura, massa magra, altura) e openGym (peso ao longo do tempo). Pressão, frequência cardíaca e fotos ficaram de fora (dado de saúde demais para o uso do time).

- Tabela `athlete_measurements` (migration 0015): data, peso, altura, % de gordura + método (bioimpedância, adipômetro, outro), cintura, alcance em pé, de ataque e de bloqueio, observações. Pelo menos uma medida por linha. RLS sem policy.
- Calculado na hora: IMC, massa magra, impulsão de ataque e de bloqueio (alcance menos alcance em pé). Altura e alcance em pé usam o último valor conhecido quando a medição não traz.
- Na aba Ficha técnica: painel "Medidas físicas" com a última medição, diferença para a anterior (sem cor de bom ou ruim), gráfico de peso, gordura, cintura e impulsão, e histórico com editar e excluir.
- Formulário em `/ficha/medidas/nova`: aceita vírgula, já traz altura e alcance em pé, mostra "na última" e as contas ao vivo.
- Fora da visão do time de propósito: ranking de peso ou gordura não faz sentido num time comunitário.
