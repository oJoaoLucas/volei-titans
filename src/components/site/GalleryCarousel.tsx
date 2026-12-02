"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CaretLeft, CaretRight } from "@phosphor-icons/react/dist/ssr";
import { GalleryImage } from "@/components/site/GalleryImage";

export type CarouselPhoto = { src: string; width: number; height: number; alt: string };

// Escolha do João em 01/12: a fila anda de uma em uma a cada 3 s, com setas, e tocar numa foto
// leva pra galeria. Para enquanto a pessoa mexe (mouse em cima, foco do teclado, dedo na tela) e
// não anda sozinha pra quem pediu menos movimento no aparelho.
const INTERVAL = 3000;

export function GalleryCarousel({ photos }: { photos: CarouselPhoto[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);

  // anda um cartão; no fim volta pro começo (e vice-versa)
  const move = useCallback((dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const item = el.querySelector("li");
    const step = item ? item.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || "0") : el.clientWidth;
    const max = el.scrollWidth - el.clientWidth;
    // parte do cartão mais próximo (a rolagem suave pode estar no meio do caminho)
    const at = Math.round(el.scrollLeft / step);
    let next = (at + dir) * step;
    if (dir === 1 && el.scrollLeft >= max - step / 2) next = 0;
    else if (dir === -1 && el.scrollLeft <= step / 2) next = max;
    el.scrollTo({ left: Math.max(0, Math.min(next, max)), behavior: "smooth" });
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    // só anda quando está na tela (sem gastar bateria lá embaixo da página)
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    if (track.current) io.observe(track.current);
    return () => {
      mq.removeEventListener("change", sync);
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (paused || !visible || reduced || photos.length < 2) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") move(1);
    }, INTERVAL);
    return () => window.clearInterval(id);
  }, [paused, visible, reduced, photos.length, move]);

  const arrow =
    "absolute top-1/2 z-10 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#0a0d19] shadow-lg transition-[transform,background-color] duration-200 hover:bg-white active:scale-95";

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <ul
        ref={track}
        aria-label="Fotos do Titans"
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 md:gap-4 lg:mx-0 lg:scroll-px-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((p, i) => (
          <li key={p.src} className="w-[68%] shrink-0 snap-start sm:w-[42%] md:w-[31%] lg:w-[calc((100%-3rem)/4)]">
            <Link
              href="/galeria"
              aria-label={`${p.alt}. Ver a galeria`}
              className="group block overflow-hidden rounded-xl transition-transform duration-200 active:scale-[0.98]"
            >
              <GalleryImage
                src={p.src}
                alt={p.alt}
                width={p.width}
                height={p.height}
                sizes="(min-width: 64rem) 24vw, (min-width: 48rem) 31vw, 68vw"
                loading={i < 4 ? "eager" : "lazy"}
                className="aspect-[3/4] w-full bg-[#0f1730] object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
              />
            </Link>
          </li>
        ))}
      </ul>
      {photos.length > 1 && (
        <>
          <button type="button" onClick={() => move(-1)} aria-label="Fotos anteriores" className={`${arrow} left-2 lg:-left-6`}>
            <CaretLeft weight="bold" className="size-5" />
          </button>
          <button type="button" onClick={() => move(1)} aria-label="Próximas fotos" className={`${arrow} right-2 lg:-right-6`}>
            <CaretRight weight="bold" className="size-5" />
          </button>
        </>
      )}
    </div>
  );
}
