import Link from "next/link";
import { GalleryImage } from "@/components/site/GalleryImage";
import type { PublicNews } from "@/lib/data/news";
import { formatNewsDate } from "@/lib/site/news-date";
import { cn } from "cn";

type Props = {
  news: PublicNews;
  /** "dark" para fundo escuro (#0a0d19), "light" para fundo claro. */
  tone?: "dark" | "light";
  /** "featured": foto ao lado do texto a partir do computador. */
  variant?: "default" | "featured";
  sizes?: string;
  priority?: boolean;
};

/** Cartão de notícia: o cartão inteiro é um link para a página da notícia. */
export function NewsCard({ news, tone = "dark", variant = "default", sizes, priority = false }: Props) {
  const dark = tone === "dark";
  const featured = variant === "featured";
  const date = formatNewsDate(news.news_date);

  return (
    <Link
      href={`/novidades/${news.slug}`}
      className={cn(
        "group flex min-h-11 flex-col gap-4 rounded-2xl transition-transform duration-200 ease-out active:scale-[0.98]",
        featured && "lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center lg:gap-10"
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#001854]">
        {news.cover ? (
          <GalleryImage
            src={news.cover.url}
            alt=""
            fill
            sizes={sizes ?? "(min-width: 64rem) 33vw, (min-width: 40rem) 50vw, 80vw"}
            priority={priority}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          // Sem foto, a data e o título moram dentro do bloco azul (escolha do João em 17/11):
          // com o escudo sozinho, o cartão parecia uma foto que não carregou.
          <>
            <div aria-hidden="true" className="net-texture absolute inset-0" />
            <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-6">
              <time dateTime={news.news_date} className="text-sm font-semibold text-gold">
                {date}
              </time>
              <h3
                className={cn(
                  "mt-2 leading-[0.95] text-white [text-wrap:balance]",
                  featured ? "text-[clamp(2.2rem,5vw,3.8rem)]" : "text-[clamp(1.9rem,2.6vw,2.4rem)]"
                )}
              >
                {news.title}
              </h3>
            </div>
          </>
        )}
      </div>
      <div className="min-w-0">
        {news.cover && (
          <>
            <time dateTime={news.news_date} className={cn("text-sm font-semibold", dark ? "text-gold" : "text-[#8a6400]")}>
              {date}
            </time>
            <h3
              className={cn(
                "mt-2 leading-[0.95] [text-wrap:balance]",
                featured ? "text-[clamp(2rem,4.5vw,3.4rem)]" : "text-[1.9rem]",
                dark ? "text-white" : "text-[#001854]"
              )}
            >
              {news.title}
            </h3>
          </>
        )}
        <p className={cn("line-clamp-4 leading-relaxed", news.cover && "mt-3", dark ? "text-white/75" : "text-[#3d4559]")}>{news.summary}</p>
      </div>
    </Link>
  );
}
