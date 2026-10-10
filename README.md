<p align="center">
  <img src="docs/readme/banner.jpg" alt="Vôlei Titans Araras: mais que vôlei, um time pra fazer parte" width="720" />
</p>

<h1 align="center">Vôlei Titans Araras</h1>

<p align="center">
  Sistema do time de vôlei amador para adultos de Araras/SP: ficha de inscrição, painel de gestão e site público.
</p>

<p align="center">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-0a0d19?style=flat-square&logo=nextdotjs" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-0a0d19?style=flat-square&logo=react" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-001854?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind-4-004dc5?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres-eebb42?style=flat-square&logo=supabase&logoColor=0a0d19" />
</p>

---

## O que tem aqui

| Parte | Para quem | O que faz |
| --- | --- | --- |
| **Ficha de inscrição** | Atletas e interessados | Inscrição completa e pedido de aula experimental, no celular ou no computador |
| **Painel de gestão** | Comissão técnica | Atletas, chamada, mensalidades, relatórios, turmas, exportações e histórico |
| **Site público** | Quem ainda não conhece o time | Landing page com as turmas da semana, galeria de fotos e contato |

> O **site público** está na branch [`landingpage1.0`](../../tree/landingpage1.0). A `main` guarda a versão em produção do sistema (inscrição e painel).

## Site público

Um site pensado para o celular, com as cores do time (azul-marinho e dourado), fontes Bebas Neue e Poppins e animações leves que respeitam quem prefere menos movimento.

<p align="center">
  <img src="docs/readme/landing-hero.jpg" alt="Primeira dobra da landing: Mais que vôlei, um time pra fazer parte" width="880" />
</p>

### Qual noite é a sua?

O quadro da semana lê as turmas direto do sistema: cada linha é uma turma, os dias de treino acendem em dourado e a turma escolhida já vai marcada para a aula experimental.

<p align="center">
  <img src="docs/readme/landing-turmas.jpg" alt="Quadro da semana com as turmas e os dias de treino" width="880" />
</p>

### Galeria

As fotos são enviadas pelo painel, comprimidas no navegador antes do envio, e aparecem na landing e na galeria, com filtro por coleção (feminino, masculino, jogos e treinos).

<p align="center">
  <img src="docs/readme/landing-conquistas.jpg" alt="Mosaico de fotos na landing" width="430" />
  <img src="docs/readme/landing-galeria.jpg" alt="Página da galeria com filtros por coleção" width="430" />
</p>

### No celular

<p align="center">
  <img src="docs/readme/landing-celular.jpg" alt="Landing no celular" width="260" />
</p>

## Painel de gestão

Área restrita da comissão técnica, em português e pensada para uso no celular.

- **Chamada** em andamento, com fechamento e relatório por turma
- **Atletas** com ficha completa, foto e histórico
- **Inscrições** e **aulas experimentais** com aviso de novos pedidos
- **Mensalidades** e **relatórios** de presença
- **Turmas**, **exportações** (Excel e PDF) e **histórico** de ações
- **Site**: envio e organização das fotos da galeria

> As telas do painel não aparecem aqui de propósito: elas mostram dados reais de atletas.

## Tecnologias

- **Next.js 16** (App Router) com **React 19** e **TypeScript**
- **Tailwind CSS 4**, componentes **shadcn/ui** e ícones **Phosphor**
- **Supabase** (Postgres e Storage), acessado só pelo servidor
- **Zod** para validar formulários e **Web Push** para avisos da comissão
- Hospedagem na **Vercel**

## Como rodar

```bash
npm install
npm run dev
```

O app precisa de um arquivo `.env.local` com as variáveis de ambiente do banco, da sessão do painel e das notificações. Os valores nunca entram no repositório.

> O Next.js desta versão tem mudanças em relação ao que costuma ser usado: antes de mexer no código, leia o guia em `node_modules/next/dist/docs/`.

## Privacidade e segurança

- Os dados dos atletas ficam só no servidor: o navegador nunca fala direto com o banco.
- O painel exige login e as ações importantes ficam registradas no histórico.
- Fotos públicas do site ficam separadas das fotos de ficha de atleta.
- Segredos e chaves ficam em variáveis de ambiente, fora do código.

## Branches

| Branch | Para quê |
| --- | --- |
| `main` | Produção: cada push publica na hora |
| `landingpage1.0` | Site público (landing e galeria) e a aba **Site** do painel |

---

<p align="center">
  Feito para o <strong>Vôlei Titans Araras</strong>, por João Lucas.
</p>
