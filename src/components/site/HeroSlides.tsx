"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export type HeroSlide = { src: string; width: number; height: number };

const SECONDS = 6;

/** Economia de dados ligada ou internet lenta: o carrossel não começa e fica só a foto principal. */
function slowConnection(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return Boolean(connection?.saveData) || ["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "");
}

/**
 * Fotos que passam por trás do hero, por cima da foto principal (que continua sendo a primeira
 * coisa a carregar). Cada foto entra por cima da anterior, devagar; no fim da volta todas somem
 * juntas e a foto principal reaparece. Só começa depois que a página terminou de carregar e fica
 * parado para quem pediu menos movimento.
 */
export function HeroSlides({ slides: allSlides }: { slides: HeroSlide[] }) {
  const [started, setStarted] = useState(false);
  // no celular passam 3 fotos (menos coisa para baixar); no computador, todas
  const [limit, setLimit] = useState(allSlides.length);
  const slides = allSlides.slice(0, limit);
  // -1 = só a foto principal; k = fotos 0..k já entraram
  const [index, setIndex] = useState(-1);
  // quantas fotos já foram montadas (a próxima é baixada antes de aparecer; nunca desmonta no meio da volta)
  const [mounted, setMounted] = useState(1);

  useEffect(() => {
    if (allSlides.length === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches || slowConnection()) return;
    const start = () => {
      if (!window.matchMedia("(min-width: 64rem)").matches) setLimit(Math.min(3, allSlides.length));
      setStarted(true);
    };
    // um tempo fixo depois do load basta: não precisa de requestIdleCallback (nem existe no Safari)
    const whenIdle = () => window.setTimeout(start, 1500);
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });
    return () => window.removeEventListener("load", whenIdle);
  }, [allSlides.length]);

  useEffect(() => {
    if (!started) return;
    const timer = window.setInterval(() => {
      setIndex((current) => {
        const next = current + 1 >= slides.length ? -1 : current + 1;
        setMounted((m) => Math.max(m, next + 2));
        return next;
      });
    }, SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, [started, slides.length]);

  if (!started) return null;

  // isolate: o z-index das fotos fica contido aqui e o gradiente do hero (irmão, logo depois) passa por cima
  return (
    <div aria-hidden="true" className="absolute inset-0 isolate">
      {slides.slice(0, mounted).map((slide, k) => {
        const on = index >= k;
        return (
          <div
            key={slide.src}
            style={{ zIndex: k + 1 }}
            className={`absolute inset-0 overflow-hidden transition-opacity duration-[1400ms] ease-out ${on ? "opacity-100" : "opacity-0"}`}
          >
            <Image
              src={slide.src}
              alt=""
              fill
              sizes="(min-width: 64rem) 54vw, 100vw"
              quality={70}
              className={
                on
                  ? "object-cover object-[55%_30%] scale-[1.05] transition-transform duration-[9000ms] ease-linear"
                  : "object-cover object-[55%_30%] scale-100"
              }
            />
            {/* mesma moldura em todas: escurece a foto e fecha as bordas com um vinhado igual, para fotos diferentes parecerem uma série */}
            <div
              className="absolute inset-0 bg-[#0a0d19]/45"
              style={{ boxShadow: "inset 0 0 90px 30px rgb(10 13 25 / 0.85)" }}
            />
          </div>
        );
      })}
    </div>
  );
}
