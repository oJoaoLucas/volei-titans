# Vôlei Titans Araras

Sistema de gestão do time de vôlei Titans Araras: atletas, chamada, mensalidades, relatórios e inscrição online, com site público do time.

Site no ar: [voleititansararas.com.br](https://voleititansararas.com.br)

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs) ![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white) ![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=flat-square&logo=shadcnui) ![Supabase](https://img.shields.io/badge/Supabase-Realtime-3FCF8E?style=flat-square&logo=supabase&logoColor=white)

![Página inicial do site público do Titans Araras](docs/prints/site-publico.webp)

## O que faz

**Site público**
- Página inicial com as turmas da semana, novidades, galeria de fotos por coleção e contato.
- Pedido de aula experimental e ficha de inscrição online, com termos e consentimento.
- SEO pronto: sitemap, robots, dados estruturados e imagens de compartilhamento.

**Painel da comissão técnica**
- Cadastro de atletas com ficha completa, foto, anamnese, atestado e histórico.
- Chamada por treino, com fechamento e relatório de presença por turma.
- Mensalidades, gastos, outras entradas, patrocinadores e prestação de contas.
- Avaliações técnicas dos atletas, com resultado e comparação com a média da turma.
- Agenda e quadro de avisos do time, com aviso de novos pedidos por notificação push.
- Atualização em tempo real entre quem está com o painel aberto (Supabase Realtime).
- Exportação em CSV, Excel e PDF (lista de atletas, ficha, presença, aniversariantes, mensalidades).
- Acessos, histórico de ações e controle de edição simultânea.
- Gestão do conteúdo do site: fotos da galeria e novidades.

**Área do atleta**
- Login próprio para o atleta conferir e atualizar os próprios dados, ficha, anamnese, atestado e avaliações.

## Stack

- Next.js 16 (App Router), React 19 e TypeScript
- Tailwind CSS 4 e componentes shadcn/ui, ícones Phosphor
- Supabase: Postgres, Storage e Realtime (migrações SQL em `supabase/migrations`)
- Zod para validação, jose e bcrypt para sessão, web-push para notificações
- ExcelJS e @react-pdf/renderer para as exportações
- Vitest para os testes

## Como rodar localmente

Requisitos: Node 20 ou mais novo e um projeto no Supabase.

```bash
git clone https://github.com/oJoaoLucas/volei-titans.git
cd volei-titans
npm install
cp .env.example .env.local
```

Preencha o `.env.local` com as variáveis listadas em `.env.example`:

| Variável | Para quê |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública (anon) do Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave de serviço, usada só no servidor |
| `ADMIN_PASSWORD_HASH` | Hash bcrypt da senha do painel (instruções no `.env.example`) |
| `SESSION_SECRET` | Segredo para assinar a sessão |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Notificações push |
| `GOOGLE_SITE_VERIFICATION` | Opcional, verificação do Search Console |

Aplique as migrações de `supabase/migrations` no seu projeto (em ordem) e rode:

```bash
npm run dev      # desenvolvimento em http://localhost:3000
npm test         # testes
npm run build    # build de produção
```

## Estrutura

```
src/
  app/            rotas: site público, inscricao/, admin/ (painel) e atleta/ (área do atleta)
  components/     componentes por área (admin, site, atleta, inscricao, ui)
  lib/
    data/         acesso ao banco, uma consulta por assunto
    validation/   schemas Zod dos formulários
    export/       CSV, Excel e PDF
    auth/         sessão e login
supabase/
  migrations/     esquema do banco, em ordem
public/           logos, ícones e fotos do site
docs/             notas de projeto e imagens do README
```

## Privacidade

Os dados dos atletas ficam só no servidor e o painel exige login. Nenhum segredo é versionado: as chaves vivem em variáveis de ambiente.

Feito por [João Lucas](https://github.com/oJoaoLucas)
