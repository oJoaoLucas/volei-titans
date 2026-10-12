import Link from "next/link";
import { ArrowRight, Camera } from "@phosphor-icons/react/dist/ssr";
import { SiteHeader } from "@/components/site/SiteHeader";
import { GalleryGrid } from "@/components/site/GalleryGrid";
import { CTA, SITE, GALLERY_COLLECTIONS } from "@/lib/site/content";
import { GALLERY_TAGS, type GalleryTag } from "@/lib/types";
import { cn } from "cn";
import type { PublicGalleryPhoto } from "@/lib/data/gallery";

/** Mural compartilhado pela galeria geral e pelas coleções com endereço próprio. */
export function GalleryPageContent({ photos, tag }: { photos: PublicGalleryPhoto[]; tag?: GalleryTag }) {
  const filters: { key: GalleryTag | null; label: string }[] = [
    { key: null, label: "Todas" },
    ...GALLERY_TAGS.map((t) => ({ key: t, label: GALLERY_COLLECTIONS[t].label })),
  ];

  return (
    <>
      <SiteHeader solid />
      <main id="conteudo" className="flex-1 pt-28 pb-20 md:pt-36 md:pb-28">
        <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
          <h1 className="text-[clamp(2.4rem,7vw,5rem)] leading-[0.9]">
            {tag ? GALLERY_COLLECTIONS[tag].label : "Galeria"} <span className="text-gold">Titans</span>
          </h1>
          <p className="mt-4 max-w-[50ch] text-[1.05rem] leading-relaxed text-white/75">
            {tag ? GALLERY_COLLECTIONS[tag].description : "Treinos, jogos e campeonatos do feminino e do masculino."} Tem mais no nosso{" "}
            <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="font-bold text-gold underline">
              Instagram
            </a>
            .
          </p>

          <nav aria-label="Filtrar fotos" className="mt-8 flex flex-wrap gap-2">
            {filters.map((f) => {
              const active = (f.key ?? undefined) === tag;
              return (
                <Link
                  key={f.label}
                  href={f.key ? `/galeria/${f.key}` : "/galeria"}
                  scroll={false}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-11 items-center rounded-full border px-5 text-sm font-bold transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.97]",
                    active ? "border-gold bg-gold text-[#0a0d19]" : "border-white/20 text-white/85 hover:border-white/50"
                  )}
                >
                  {f.label}
                </Link>
              );
            })}
          </nav>

          <p className="mt-6 text-sm text-white/60">{photos.length} {photos.length === 1 ? "foto" : "fotos"} nesta coleção</p>
          <div className="mt-6">
            {photos.length > 0 ? (
              <GalleryGrid photos={photos} />
            ) : (
              <div className="flex flex-col items-start gap-4 rounded-2xl border border-white/10 bg-[#0f1730] p-8">
                <Camera weight="duotone" className="size-10 text-gold" aria-hidden="true" />
                <p className="max-w-[44ch] text-white/80">
                  {tag ? `Ainda não tem foto de ${GALLERY_COLLECTIONS[tag].label.toLowerCase()} por aqui.` : "As fotos estão chegando."} Enquanto isso,
                  acompanha o time no Instagram.
                </p>
                {tag && (
                  <Link href="/galeria" className="font-bold text-gold underline">
                    Ver todas as fotos
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="mt-16 flex flex-col items-start gap-5 border-t border-white/10 pt-10 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-heading text-[2.2rem] leading-none tracking-wide">
              Quer aparecer na próxima? <span className="text-gold">Vem pro time.</span>
            </p>
            <Link
              href={CTA.trial.href}
              className="inline-flex h-14 shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-gold px-6 text-[0.85rem] font-bold sm:px-7 sm:text-base text-[#0a0d19] transition-[transform,background-color] duration-200 hover:bg-[#f5c95c] active:scale-[0.97]"
            >
              {CTA.trial.label}
              <ArrowRight weight="bold" className="size-5" />
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
