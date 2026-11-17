import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";
import { NewsCard } from "@/components/site/NewsCard";
import { Reveal } from "@/components/site/Reveal";
import { listPublicNews } from "@/lib/data/news";
import { SITE } from "@/lib/site/content";
import { pageMetadata } from "@/lib/site/metadata";

export const revalidate = 300;

const DESCRIPTION = "Conquistas, campeonatos e avisos do Vôlei Titans Araras, direto do time.";

export async function generateMetadata(): Promise<Metadata> {
  const news = await listPublicNews();
  return pageMetadata({
    title: "Novidades",
    description: DESCRIPTION,
    path: "/novidades",
    // lista vazia mostra só o aviso: não vale indexar
    noindex: news.length === 0,
  });
}

export default async function NovidadesPage() {
  const news = await listPublicNews();
  const [first, ...others] = news;

  return (
    <>
      <SiteHeader solid />
      <main id="conteudo" className="flex-1 pt-28 pb-20 md:pt-36 md:pb-28">
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
          <h1 className="text-[clamp(2.4rem,7vw,5rem)] leading-[0.9]">
            Novidades do <span className="text-gold">Titans</span>
          </h1>
          <p className="mt-4 max-w-[50ch] text-[1.05rem] leading-relaxed text-white/75">
            O que está acontecendo com o time: conquistas, campeonatos e avisos.
          </p>

          {first ? (
            <div className="mt-10 md:mt-14">
              <Reveal>
                <NewsCard news={first} variant="featured" priority sizes="(min-width: 64rem) 55vw, 100vw" />
              </Reveal>
              {others.length > 0 && (
                <ul className="mt-12 grid gap-10 sm:grid-cols-2 md:mt-16 lg:grid-cols-3">
                  {others.map((n, i) => (
                    <Reveal as="li" key={n.id} delay={(i % 3) * 0.06}>
                      <NewsCard news={n} />
                    </Reveal>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="mt-10 flex max-w-[44ch] flex-col items-start gap-4 rounded-2xl border border-white/10 bg-[#0f1730] p-8">
              <p className="text-white/80">Ainda não tem novidade publicada. Acompanhe o time no Instagram.</p>
              <a
                href={SITE.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center font-bold text-gold underline"
              >
                {SITE.instagramHandle}
              </a>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
