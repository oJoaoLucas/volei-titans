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

## Fora do código (falta fazer)
1. **Vercel, domínio:** tirar o redirecionamento da raiz `voleititansararas.com.br` para a inscrição, para o domínio apontar para o app. Conferir também `www.` (redirecionar para a raiz).
2. **Publicar:** mesclar a branch `landingpage1.0` na `main` (push na `main` publica em produção). O último deploy da `main` foi **bloqueado** pela Vercel; liberar antes.
3. **Conferir em produção** depois do deploy: `/`, `/galeria`, `/galeria/feminino`, `/robots.txt`, `/sitemap.xml`, uma URL inexistente (deve dar 404) e `painel.` e `inscricao.` funcionando como antes.
4. **Search Console:**
   - Adicionar a propriedade **Domínio** `voleititansararas.com.br` (verificação por registro TXT no DNS).
   - Enviar o sitemap: `https://voleititansararas.com.br/sitemap.xml`.
   - Em "Inspeção de URL", pedir indexação da home e da galeria.
   - Depois de alguns dias, olhar **Páginas** (indexadas, não indexadas, 404) e **Aprimoramentos** (dados estruturados, Core Web Vitals).
5. **Google Meu Negócio:** o endereço e o telefone da landing devem ser iguais aos do perfil (ajuda a busca local).
6. **Medir de verdade:** rodar Lighthouse (mobile) na URL publicada; o que foi medido até aqui é só tamanho de JS em build local.

## Observações
- A ficha de inscrição não é indexada de propósito: o funil é landing → "Agendar aula experimental".
- Os textos e fotos vêm do Instagram do time; trocar foto ou legenda é pelo painel (`/admin/site`).
