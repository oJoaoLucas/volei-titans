# Revisão local da landing Titans

Data: 06/10/2026. Sem publicação, commit, migration ou escrita no banco.

## Direção e ferramentas usadas

- Guia principal: `docs/superpowers/specs/2026-10-01-landing-galeria-design.md` e o handoff na pasta acima.
- Mantidos: azul-marinho, dourado, Bebas Neue, Poppins, alternância de seções e quadro semanal.
- Skill realmente usada: `imagegen`, pelo gerador de imagens do ChatGPT. Uma imagem conceitual decorativa, sem atletas ou evento fictício.
- Sharp já instalado: conversão dos originais reais para WebP, sem gerar pessoas, retocar rostos ou adicionar elementos.
- Navegador do Codex: revisão em 1280px e 375px. Documentação local do Next 16: build e componente Image.
- Não foram usadas skills de Adobe, Figma, humanizer ou impeccable nesta revisão.

## Alterações

- A pedido do João, embeds do Instagram substituídos por “Fale com o Titans”: WhatsApp, e-mail, Instagram, YouTube, aula experimental e inscrição.
- Posts antigos e gestão no painel preservados; a landing não consulta mais os posts.
- Mapa real do Google incorporado, com `loading="lazy"` e link “Como chegar”. Política de privacidade ajustada ao comportamento.
- Novas versões maiores de seis fotos reais, recortes das equipes ajustados por CSS, sem apagar versões anteriores.
- Imagem conceitual discreta na seção de três passos. `alt=""` porque é decorativa.
- Botão flutuante compacto no celular; CTA do quadro permanece em uma linha.
- Imagens de galeria mantêm otimização do Next. Se falhar, tentam uma vez a URL pública original. Se ambas falharem, mostram estado de indisponibilidade com espaço reservado.
- `sizes` e fechamento do menu usam os mesmos limites em rem do Tailwind. Verificado em 1100px: `64rem` já corresponde ao layout desktop, mesmo com a fonte de 18px. O handoff tinha uma interpretação incorreta dos rem em media queries.

## Origem dos novos arquivos de imagem

Todos os originais reais abaixo já estavam em `../fotos-instagram/`, baixados do Instagram oficial do time. Nenhum download novo. Conteúdo de origem: `../landing-conteudo-instagram.md`.

| Arquivo em public/site | Original | Dimensões | Bytes |
| --- | --- | --- | --- |
| hero-ataque-v2.webp | dia-delas-01.jpg | 1200 x 1600 | 159820 |
| time-feminino-v2.webp | em-quadra-01.jpg | 1284 x 1600 | 364334 |
| time-masculino-30-v2.webp | masculino-30-01.jpg | 1200 x 1600 | 168072 |
| trofeu-equipe-v2.webp | trofeu-feminino-14.jpg | 1200 x 1600 | 175796 |
| conceito-quadra.webp | Geração do ChatGPT, decorativa | 1536 x 1024 | 55304 |

As fotos maiores continuam sendo redimensionadas pelo Next conforme a tela. Mais pixels não comprovam melhoria de desempenho. Fotos restantes, logos e galeria são os ativos preexistentes; nenhuma origem nova é atribuída a eles nesta revisão. A foto proibida `trofeu-feminino-09.jpg` não foi usada.

Original gerado preservado fora do repositório, na máquina de quem gerou.

### Prompt da imagem conceitual

Crie uma imagem conceitual decorativa para o site de um time amador brasileiro de voleibol, Titans Araras. Não representa um jogo real nem evento do time. Fotografia editorial cinematográfica horizontal 1536x1024: detalhe de uma bola de vôlei profissional azul e branca no piso de uma quadra coberta, canto inferior direito; rede de vôlei desfocada e muito discreta no fundo à direita, uma linha fina de quadra dourada atravessando o piso. Paleta azul-marinho profundo #001854 e quase preto #0a0d19, luz quente dourada #EEBB42 suave incidindo na bola, piso realista. A metade esquerda e os dois terços superiores são majoritariamente azul-marinho liso escuro com pouquíssimo detalhe, espaço negativo para texto branco sobreposto via HTML. Composição sofisticada e silenciosa, objeto pequeno para não competir com título nem passos. Sem pessoas, sem atletas, sem logos, sem símbolos de marca, sem letras, sem números, sem textos, sem troféus. Não adicionar efeitos neon, flare excessivo, fumaça ou confete. Alta qualidade, textura natural, sem aparência plástica.

## Validação e limites

- Build inicial e build final passaram (`npm run build`), incluindo `/galeria/[tag]`. TypeScript (`npx tsc --noEmit`), lint dos componentes e rotas alterados e `git diff --check` também passaram.
- Revisão no navegador: contato e mapa em 375px; contato e imagem conceitual em 1280px; galeria, próxima foto, Esc, filtro Masculino e seleção de turma no link de aula experimental.
- Fotos remotas foram verificadas carregadas, mas o otimizador ainda registrou timeouts intermitentes durante a sessão. A URL pública também respondeu 200 pelo Node. O timeout inicial foi intermitente; não se atribuiu uma causa permanente ao código. O caminho de falha dupla da imagem não foi forçado nesta sessão.
- A landing não renderiza nenhum iframe de Instagram.
- Lint global encontrou sete erros anteriores no painel (chamada, AttendanceForm, CategoryDialog e OpenTrainings), além de um aviso no PDF. Não foram alterados por estarem fora deste lote.
- Painel `/admin/site` revisado com login autorizado: busca sem acento, filtro Masculino (1/16), destaques (6/16), estado vazio, limpeza de filtros e edição aberta/cancelada com prévia. Sem escrita no banco; envio, salvar, ocultar, destacar e excluir não foram acionados.
- Busca por legenda, etiqueta e publicação adicionadas à gestão existente. Posts do Instagram preservados como links salvos no painel; textos deixaram de prometer exibição na landing.
- Coleções com endereços próprios: `/galeria/feminino`, `/galeria/masculino`, `/galeria/jogos`, `/galeria/treinos`. Usam as etiquetas e fotos existentes, com metadados próprios, mural e ampliação. Links antigos com `?f=` continuam funcionando. Revalidação dessas páginas incluída nas ações existentes.
- Feminino mostrou 15 fotos; Treinos não possui fotos publicadas e usa estado vazio. Não foram adicionados registros ou criadas estruturas de álbum no banco.
- Skill Supabase usada para orientar a revisão, sem mudar schema, RLS ou credenciais.
- Leitor de tela, Lighthouse, Vercel e domínio não foram validados.

## Compressão solicitada pelo João

- Seis derivados novos regenerados dos originais, com até 1600px no lado maior e WebP até 400 KB cada. Originais preservados.
- Total dos seis derivados: 3175572 → 1100570 bytes. Economia de 65.3%. Não é medição de velocidade da página.
- Upload prepara as fotos na seleção, antes de enviar, e mostra peso original/final. Limite de 400 KB e 1600px; falhas bloqueiam o original. O servidor também rejeita arquivo acima de 400 KB e dimensões declaradas acima de 1600px. MIME real da compressão preservado para navegadores sem exportação WebP.
- Teste no navegador: em-quadra-01.jpg passou de 4719 KB para 291 KB. A foto ficou somente na seleção local e foi retirada, sem clicar em Enviar. Fotos já existentes no Storage não foram substituídas.

## Revisão de 09/10/2026 (desempenho, base e limpeza)

Sem alteração de banco e sem escrita de conteúdo. Ferramentas realmente usadas: skills `seo-audit` (só o checklist, o crawler não se aplica a site sem publicação), `web-performance-optimization`, `modern-web-guidance` (guias de prioridade da imagem LCP, `content-visibility` e fallback de fonte), `ponytail-audit` e `ponytail`. Segunda passada do mesmo dia: `impeccable` (crítica em modo degradado, ver abaixo), `design:design-critique`, `humanizer`, `design:accessibility-review` e `review-animations` (invocada pelo João; sem o `STANDARDS.md`, só com as 10 regras do próprio `SKILL.md`). Não rodou: `landing-page-guide-v2`.

### Base e SEO
- `sitemap.ts` com a landing, a galeria e as coleções que têm foto; `robots.ts` aponta para ele.
- Metadados por rota (título, descrição, canonical) por `lib/site/metadata.ts`; coleção sem foto sai com `noindex`.
- Imagem de compartilhamento própria da landing (`opengraph-image.jpg`, 152 KB): logo e frase, sem foto de atleta.

### Desempenho
- **Causa de a landing ser renderizada a cada visita:** `app/not-found.tsx` chamava `headers()`, o que deixava o app inteiro dinâmico, e o `revalidate` não valia. O 404 agora é estático (um botão "Voltar ao início": o proxy leva "/" ao lugar certo de cada endereço).
- `/galeria` deixou de ler `searchParams`: o antigo `?f=<etiqueta>` é redirecionado (308) no `proxy.ts` para `/galeria/<etiqueta>`. As coleções usam `generateStaticParams`.
- Resultado no build: `/`, `/galeria`, `/galeria/<etiqueta>`, `/privacidade`, `/termos` e o 404 são estáticos, com revalidação de 5 minutos.
- `motion` saiu do site: Reveal, menu do celular, sanfona e quadro da semana usam CSS e IntersectionObserver (`[data-reveal]` em `globals.css`). Mesmos gestos, mesma curva, `prefers-reduced-motion` respeitado.
- JS da primeira carga (sem comprimir / gzip): home 730 → 592 KB / 229 → 181 KB; galeria 714 → 590 KB / 222 → 181 KB; `/privacidade` sem mudança (515 KB). Medido com `next build`, não com Lighthouse (não instalado).

### Limpeza
- 10 arquivos sem importador (9 componentes `ui/` e `lib/utils.ts`), 13 exports sem uso e 8 dependências sem uso (`react-hook-form`, `@hookform/resolvers`, `clsx`, `tailwind-merge`, `date-fns`, `qrcode`, `tailwindcss-animate`, `react-day-picker`) mais `motion`.
- 10 imagens de `public/site/` sem referência e o componente `InstagramEmbeds`.

### Movimento (review-animations)
- Hero: a foto deixou de animar `filter: blur` (imagem grande); entrada em 700 ms (era 1100), texto em 500 ms (era 700), linha em 600 ms (era 900). Só transform e opacity na foto.
- Revelar ao rolar: 450 ms (era 600), cortina 700 ms (era 900). O gesto `none` só marca o bloco como revelado (usado nas barras do quadro da semana).
- Cabeçalho: `height` e o tamanho do logo deixaram de ser animados (propriedade de layout); fundo e borda em 200 ms.
- Sanfona do FAQ 240 ms, linha do quadro 200 ms, barras 400 ms, zoom da foto da galeria 300 ms (era 500). Sombra dos botões do hero não anima mais.
- Mantido por decisão: a sanfona anima `grid-template-rows` (única forma de animar altura automática sem JS; conteúdo pequeno, uma por vez).

### Bug encontrado e corrigido
- As fotos com "cortina" nunca apareciam depois da troca do `motion` por CSS: o elemento observado nascia 100% cortado por `clip-path`, ficava com área visível zero e o IntersectionObserver nunca o revelava. O corte agora vai no filho do elemento observado (`[data-reveal="curtain"] > *`). Verificado por captura depois de rolar até cada foto.

### Crítica de design (impeccable, DEGRADADA)
Rodada em contexto único, sem o detector (`impeccable detect` depende do launcher, que baixa binário) e sem sub-agentes. Vale como leitura de design, não como crítica completa. Pontos e o que foi feito:
1. "O que você encontra" era grade de cartões iguais com ícone: virou lista tipográfica ao lado da foto (sem caixa e sem ícone), com "Competição o ano todo" em dourado.
2. Mesmo "subir ao rolar" em quase tudo: cabeçalhos e logos dos apoiadores deixaram de animar (22 para 11 revelações); ficam fotos, passos, mosaico e o quadro da semana.
3. Não alterado, anotado: logos dos apoiadores com fundos muito diferentes (alguns retângulos escuros dentro do cartão branco). Vem dos arquivos de origem.
4. Não alterado, anotado: o botão flutuante do WhatsApp cobre o canto de conteúdo em alguns trechos no computador.
5. Não alterado: o mesmo CTA dourado aparece no topo e no hero (repetição intencional).

### Textos e acessibilidade
- Sem travessão nem meia-risca em texto visível. Corrigida a concordância da resposta "Preciso saber jogar?" ("antes que a equipe ajuda").
- Novo link "Pular para o conteúdo" (primeiro item da ordem de foco) e `id="conteudo"` nos dois `<main>`.
- Filtro do quadro da semana: botões de alternância com `aria-pressed` em vez de `radio` sem navegação por setas.
- Conferido no código: foco visível global, alvos de toque de 44 px ou mais, `alt=""` nas decorativas, `lang="pt-BR"`, movimento reduzido tratado em todo CSS novo, lightbox em `<dialog>` com Esc e setas.

### Não testado
- Lighthouse (LCP, CLS e INP em dispositivo), leitor de tela (VoiceOver/NVDA), zoom de 200% e a prévia real em WhatsApp.
- As telas do painel depois da limpeza (só tsc, lint e build).
- Contraste foi estimado por conta do código (tokens), não medido na página renderizada.

### Legenda no envio e galeria atualizando sozinha (12/10/2026)
- Envio de fotos no painel: cada foto escolhida ganha miniatura e um campo de legenda (opcional, até 140 caracteres, mesma regra da edição). A ação valida no servidor e grava junto com a foto.
- As ações do painel (enviar, editar, ocultar, destacar, excluir) já chamavam `revalidatePath` de `/`, `/galeria` e das coleções; passaram a incluir `/sitemap.xml`. Com as páginas estáticas, a primeira visita depois da mudança já mostra a foto nova, sem esperar os 5 minutos do `revalidate`.
- Verificado com `next build` + `next start`: antes 16 fotos na galeria; enviei 1 foto de teste com legenda; a galeria já mostrou 17 e a legenda em ~3 s; apaguei pelo painel e voltou a 16. A foto de teste foi removida do banco e do Storage.
- Não testado: o envio de várias fotos de uma vez com legendas diferentes; o efeito na mosaico da página inicial (só entra o que for marcado como destaque).

### Capa com fotos passando, SEO e lançamento (12/10/2026)
- **Carrossel de fundo no hero** (`HeroSlides`): usa os destaques do painel (2 ou mais; senão as fotos fixas). Começa só depois do `load` da página, cada foto entra por cima da anterior em 6 s, a volta termina revelando a foto principal. Cada foto fica mais escura e com a mesma moldura (vinhado igual). Parado para quem pediu menos movimento. Confirmado em build de produção: 5 fotos, uma entra por vez, e a volta reabre a principal.
- **Fotos novas na galeria:** 7 fotos da pasta `dive titans` (HEIC) convertidas e enviadas pelo painel em 4 lotes: 3 em masculino e treinos, 2 em treinos, 1 em feminino e jogos, 1 em feminino. Sem legenda (nada inventado). A galeria foi de 16 para 23 fotos.
- **Coleções atualizando na hora:** o padrão `/galeria/[tag]` não invalidava as coleções geradas por `generateStaticParams`; `refresh()` agora revalida cada `/galeria/<etiqueta>`. Testado: coleção treinos 5, 6 com a foto de teste, 5 depois de apagar.
- **"O que você encontra":** a foto de uma atleta com troféu foi trocada pela foto do time masculino 30+ com a bandeira, que preenche a coluna na altura da lista (no celular fica 3:4).
- **Rodapé:** removido o link "Área da equipe".
- **Indexação:** `robots.txt` por endereço (raiz libera e aponta o sitemap; `painel.` e `inscricao.` bloqueiam tudo), `noindex` em `/admin/*`, `/inscricao` e nas páginas de "recebido", sitemap com `/`, `/galeria`, coleções com foto, `/privacidade` e `/termos`, manifest do painel fora do site público, logo leve (`logo-512.png`) no JSON-LD e verificação opcional do Search Console por `GOOGLE_SITE_VERIFICATION`.

### Celular mais curto (12/10/2026)
- Página no celular (390 px) passou de 16 041 px (19 telas) para ~11 950 px (14 telas): base de fonte de 16 px no site público abaixo de 640 px (o resto do app segue 18 px), espaçamentos das seções menores, títulos com mínimo menor, apoiadores em 3 colunas, mosaico com 4 fotos e foto dos benefícios mais baixa.
- Aviso: tudo em `rem` encolhe junto no celular; se algum texto ficar pequeno demais, ajustar pelo `clamp` do título ou pela classe do bloco, não pela base.

