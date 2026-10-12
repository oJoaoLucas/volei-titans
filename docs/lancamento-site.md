# Checklist de lançamento do site público

Estado em 12/10/2026. "Feito" = está no código e foi conferido em build de produção local.

## No código (feito)
| Item | Como está |
|---|---|
| `robots.txt` | Por endereço. Domínio raiz: libera tudo, bloqueia `/admin` e `/api`, aponta o sitemap. Subdomínios (`painel.`, `inscricao.`): bloqueiam tudo. |
| `sitemap.xml` | `/`, `/galeria`, coleções que têm foto, `/privacidade`, `/termos`. Atualiza sozinho quando entra ou sai foto. |
| 404 | Página própria, status 404 real, `noindex`. Coleção inexistente (`/galeria/xyz`) também dá 404. |
| Coleção sem foto | Existe, mas sai com `noindex` e fora do sitemap. |
| Redirecionamento antigo | `/galeria?f=<etiqueta>` vai para `/galeria/<etiqueta>` (308). |
| `noindex` | Painel (`/admin/*`, inclusive o login), ficha (`/inscricao`) e páginas de "recebido". |
| Título, descrição e canonical | Por página (landing, galeria, coleções, privacidade, termos). |
| Compartilhamento | Imagem própria (`opengraph-image.jpg`) para Open Graph e Twitter. |
| Dados estruturados | `SportsOrganization` e `FAQPage` (JSON-LD) na landing. |
| Idioma | `pt-BR`. |
| Manifest | O do painel não é oferecido no site público. |
| Verificação do Search Console | Opcional por variável `GOOGLE_SITE_VERIFICATION` (não precisa se usar a propriedade de domínio por DNS). |

## Lançamento (feito em 12/10/2026)
- Versão nova na `main` (`8cf1fbb`) e deploy de produção **Ready**.
- Causa do deploy bloqueado: a conta Vercel não tinha o GitHub conectado (o autor do commit, `oJoaoLucas`, não era reconhecido). Conectado em Vercel > Account > Authentication > GitHub.
- Domínios: `voleititansararas.com.br` serve a Produção (sem redirecionamento) e `www.` redireciona (308) para a raiz. `inscricao.` e `painel.` continuam como estavam. O DNS (registro.br) já apontava para a Vercel.
- Conferido no endereço real: `/`, `/galeria`, coleções, `/privacidade`, `/termos` (200); URL inexistente e coleção inexistente (404); `/galeria?f=` (308); `robots.txt`; `sitemap.xml` com 8 URLs; 23 fotos na galeria.

## Search Console (feito em 12/10/2026)
- Propriedade **Prefixo de URL** `https://voleititansararas.com.br/`, verificada pelo arquivo HTML `public/google5bd479bb30d9913b.html` (**não apagar**: perde a verificação).
- Sitemap `sitemap.xml` enviado (a leitura inicial pode aparecer como "não foi possível buscar" até o Google rodar; o arquivo responde 200 em XML).
- Indexação solicitada para `/` e `/galeria`.

## Falta fazer
1. **Search Console, nos próximos dias:** olhar **Páginas** (indexadas, não indexadas, 404), **Sitemaps** (status "Sucesso") e **Core Web Vitals**. Pedir indexação também das coleções (`/galeria/feminino`, etc.) se demorarem.
2. **Google Meu Negócio:** endereço e telefone iguais aos da landing.
3. **Medir de verdade:** Lighthouse (mobile) na URL publicada.
4. **Segurança da conta Vercel:** ativar a verificação em duas etapas (a Vercel está pedindo).
5. Opcional: propriedade de **Domínio** (registro TXT no registro.br) para cobrir também `www.` e os subdomínios.

## Observações
- A ficha de inscrição não é indexada de propósito: o funil é landing → "Agendar aula experimental".
- Os textos e fotos vêm do Instagram do time; trocar foto ou legenda é pelo painel (`/admin/site`).
