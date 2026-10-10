# Landing page + galeria do Vôlei Titans Araras (MVP)

Data: 01/10/2026. Status: montado e testado no local (sem deploy).

## Decisões (com o João)
- **Mesmo app**, não projeto separado. `voleititansararas.com.br` abre a landing (`/`) e a galeria (`/galeria`); `inscricao.` e `painel.` continuam como estão. Assim o site lê turmas, fotos e posts pelo servidor, sem abrir o banco para a chave anon.
- **Instagram:** posts escolhidos no painel (colar o link), mostrados com o embed oficial em iframe. Sem token da Meta. Máximo de 6.
- **Galeria:** mural único com filtro por etiqueta (feminino, masculino, jogos, treinos). Fotos sobem pelo painel (aba Site).
- **Visual:** seções escuras e claras alternadas. O resto segue o mundo da marca: azul-marinho, dourado, Bebas Neue e Poppins.
- **Botão principal:** "Agendar aula experimental", que leva para `/inscricao?tipo=experimental` (com `&turma=<id>` quando a pessoa escolhe a turma no quadro da semana).

## Estrutura da página
Hero (foto de ataque, a "rede" dourada) → Quem somos → O que você encontra (bento) → Qual noite é a sua? (quadro da semana, vindo do banco) → Troféu + Masculino 30+ + mosaico da galeria → Instagram → Como entrar (3 passos) → Onde treinamos (mapa só carrega quando a pessoa clica) → Perguntas frequentes → Apoiadores → Vem pro time → Rodapé. O WhatsApp fica no botão flutuante.

## Dados
- Migration `0012_site_gallery.sql`: tabelas `gallery_photos` e `instagram_posts`, com RLS ligado e sem policies, e o bucket público `site-gallery` (5 MB, só webp/jpeg/png; envio só pela service_role).
- Turmas: `categories` ativas, com dia de treino e sem a Comissão Técnica. O rótulo tira os dias do nome.
- Textos fixos: `src/lib/site/content.ts`, tirados do Instagram e revisados com a skill humanizer, sem travessão.
- Fotos fixas: `public/site/` (webp). Os originais do Instagram ficam fora do repositório, em `../fotos-instagram/`.

## Contrato de direção (impeccable, caminho guiado pelo código)
- **THESIS:** a página é a semana de treino do Titans. A prova é o quadro "Qual noite é a sua?", que acende os dias de cada turma. Ela recusa o padrão de clube esportivo com hero centralizado e três cartões iguais.
- **OWN-WORLD:** azul-marinho quase preto (#0a0d19) e azul-marinho da marca (#001854), com o dourado #EEBB42 como linha de quadra. Os títulos vão em Bebas, o texto em Poppins, e as fotos reais do time ficam sem filtro.
- **STORY:** quem chega entende que o time é amador e adulto e que tem lugar pra ela. Vê as turmas e a noite de cada uma, acredita pelas conquistas e pelas fotos, e marca a aula experimental.
- **FIRST VIEWPORT:** texto à esquerda ("Mais que vôlei. / Um time pra fazer parte."), foto de ataque ocupando 54% da direita e uma linha dourada que atravessa até a foto. O botão dourado de aula experimental e o de WhatsApp ficam sob o subtítulo. No celular, a foto vira fundo com degradê.
- **FORM:** estrutura sobre um mundo já existente. Interação marcante: o quadro da semana, com filtro por naipe, barras douradas que crescem e a turma escolhida levando ao formulário já marcado. Movimento: entrada do hero (subida com desfoque, a linha se desenhando, a foto entrando em foco) e cortina nas fotos ao rolar.
- **FINISH:** sem revisão e sem documentação, não está terminado. Este build termina com a revisão final, o veredito, o DESIGN.md e a origem registrada de cada imagem que vai para produção.

## O que ficou de fora / pendências
- **Embeds do Instagram:** os posts do Titans aparecem como "link quebrado" no embed. Provavelmente a opção de incorporar está desligada na conta (Instagram → Configurações → Compartilhamento e reutilização → Incorporações). Cada cartão tem o link "Ver no Instagram" como saída.
- **Deploy:** apontar `voleititansararas.com.br` para este projeto na Vercel. Hoje a raiz redireciona para a inscrição na configuração de domínios.
- **Horário por turma:** nenhuma turma tem `training_time` cadastrado, então o site mostra "entre 19h e 22h".
- **Fotos em alta:** as do Instagram têm no máximo 3024px e já servem. Trocar quando houver os originais.
