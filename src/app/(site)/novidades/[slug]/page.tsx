import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowLeft, ArrowRight, InstagramLogo } from "@phosphor-icons/react/dist/ssr";
import { GalleryImage } from "@/components/site/GalleryImage";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getPublicNewsBySlug, listPublicNews } from "@/lib/data/news";
import { CTA, SITE } from "@/lib/site/content";
import { pageMetadata } from "@/lib/site/metadata";
import { formatNewsDate } from "@/lib/site/news-date";
import { newsParagraphs } from "@/lib/site/news-slug";

export const revalidate = 300;
// notícia publicada depois do último deploy abre sem novo deploy
export const dynamicParams = true;

type Props = { params: Promise<{ slug: string }> };

// a página e os metadados leem a mesma notícia: uma consulta só por requisição
const newsOf = cache((slug: string) => getPublicNewsBySlug(slug));

export async function generateStaticParams() {
  const news = await listPublicNews();
  return news.map((n) => ({ slug: n.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const news = await newsOf(slug);
  if (!news) return { robots: { index: false, follow: false } };
  return {
    ...pageMetadata({ title: news.title, description: news.summary, path: `/novidades/${news.slug}` }),
    ...(news.cover
      ? { openGraph: { title: news.title, description: news.summary, images: [{ url: news.cover.url, width: news.cover.width, height: news.cover.height }] } }
      : {}),
  };
}

export default async function NewsPage({ params }: Props) {
  const { slug } = await params;
  const news = await newsOf(slug);
  if (!news) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: news.title,
    datePublished: news.news_date,
    mainEntityOfPage: `${SITE.url}/novidades/${news.slug}`,
    ...(news.cover ? { image: [news.cover.url] } : {}),
    publisher: { "@type": "SportsOrganization", name: SITE.name, url: SITE.url },
  };

  return (
    <>
      <SiteHeader solid />
      <main id="conteudo" className="flex-1 pt-28 pb-20 md:pt-36 md:pb-28">
        <article className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
          <Link
            href="/novidades"
            className="group inline-flex min-h-11 items-center gap-2 text-sm font-bold text-white/80 transition-colors duration-200 hover:text-white"
          >
            <ArrowLeft weight="bold" className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
            Todas as novidades
          </Link>

          <header className="mt-4 max-w-[65ch]">
            <time dateTime={news.news_date} className="text-sm font-semibold text-gold">
              {formatNewsDate(news.news_date)}
            </time>
            <h1 className="mt-3 text-[clamp(2.4rem,7vw,5rem)] leading-[0.9] [text-wrap:balance]">{news.title}</h1>
          </header>

          {news.cover && (
            <GalleryImage
              src={news.cover.url}
              alt=""
              width={news.cover.width}
              height={news.cover.height}
              priority
              sizes={news.cover.height > news.cover.width ? "(min-width: 40rem) 30rem, 100vw" : "(min-width: 64rem) 60rem, 100vw"}
              // a foto aparece inteira: antes, no computador, ela virava uma faixa larga que cortava as pessoas.
              // Foto em pé fica mais estreita pra não passar muito da altura da tela.
              className={`mt-8 h-auto w-full rounded-2xl bg-[#0f1730] md:mt-12 ${news.cover.height > news.cover.width ? "max-w-[30rem]" : "max-w-[60rem]"}`}
            />
          )}

          <div className="mt-8 flex max-w-[65ch] flex-col gap-5 text-[1.1rem] leading-[1.75] text-white/85 md:mt-12">
            {newsParagraphs(news.body).map((p, i) => (
              <p key={i} className="whitespace-pre-line [text-wrap:pretty]">
                {p}
              </p>
            ))}
          </div>

          {news.instagram_url && (
            <a
              href={news.instagram_url}
              target="_blank"
              rel="noreferrer"
              className="mt-10 inline-flex h-12 items-center gap-2 rounded-full border border-white/25 px-6 text-sm font-bold text-white transition-[border-color,background-color,transform] duration-200 hover:border-gold hover:bg-white/5 active:scale-[0.97]"
            >
              <InstagramLogo weight="bold" className="size-5" />
              Ver o post no Instagram
            </a>
          )}

          <div className="mt-16 flex flex-col items-start gap-5 border-t border-white/10 pt-10 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-heading text-[2.2rem] leading-none tracking-wide">
              Quer fazer parte? <span className="text-gold">Vem pro time.</span>
            </p>
            <Link
              href={CTA.trial.href}
              className="inline-flex h-14 shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-gold px-6 text-[0.85rem] font-bold sm:px-7 sm:text-base text-[#0a0d19] transition-[transform,background-color] duration-200 hover:bg-[#f5c95c] active:scale-[0.97]"
            >
              {CTA.trial.label}
              <ArrowRight weight="bold" className="size-5" />
            </Link>
          </div>
        </article>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
