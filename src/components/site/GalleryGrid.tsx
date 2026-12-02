"use client";

import { GalleryImage } from "@/components/site/GalleryImage";
import { useCallback, useEffect, useRef, useState } from "react";
import { CaretLeft, CaretRight, X } from "@phosphor-icons/react/dist/ssr";
import type { PublicGalleryPhoto } from "@/lib/data/gallery";

function formatDate(date: string | null) {
  if (!date) return null;
  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y}`;
}

// Com centenas de fotos, montar todas de uma vez deixava a página pesada no celular:
// mostra um lote e o resto vem no "Carregar mais". A foto ampliada continua passando por todas.
const PAGE = 36;

/** Mural em colunas; tocar numa foto abre ela grande, com setas e teclado (← → Esc). */
export function GalleryGrid({ photos }: { photos: PublicGalleryPhoto[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const [shown, setShown] = useState(PAGE);
  const visible = photos.slice(0, shown);
  const rest = photos.length - visible.length;
  const current = index === null ? null : photos[index];

  const openAt = (i: number) => {
    setIndex(i);
    dialog.current?.showModal();
  };
  const close = useCallback(() => dialog.current?.close(), []);
  const step = useCallback(
    (delta: number) =>
      setIndex((i) => {
        if (i === null) return i;
        const next = (i + delta + photos.length) % photos.length;
        // ao avançar na foto ampliada além do lote, o mural acompanha
        setShown((n) => (next >= n ? Math.ceil((next + 1) / PAGE) * PAGE : n));
        return next;
      }),
    [photos.length]
  );

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    const onClose = () => setIndex(null);
    el.addEventListener("keydown", onKey);
    el.addEventListener("close", onClose);
    return () => {
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("close", onClose);
    };
  }, [step]);

  return (
    <>
      <ul className="columns-2 gap-3 md:columns-3 md:gap-4 xl:columns-4">
        {visible.map((p, i) => (
          <li key={p.id} className="mb-3 break-inside-avoid md:mb-4">
            <button
              type="button"
              onClick={() => openAt(i)}
              className="group block w-full overflow-hidden rounded-xl text-left transition-transform duration-200 active:scale-[0.98]"
              aria-label={p.caption ? `Ampliar foto: ${p.caption}` : "Ampliar foto"}
            >
              <GalleryImage
                src={p.url}
                alt={p.caption ?? "Foto do Titans"}
                width={p.width}
                height={p.height}
                sizes="(min-width: 80rem) 24vw, (min-width: 48rem) 32vw, 50vw"
                loading={i < 4 ? "eager" : "lazy"}
                className="w-full bg-[#0f1730] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] motion-reduce:transform-none motion-reduce:transition-none"
              />
            </button>
          </li>
        ))}
      </ul>

      {rest > 0 && (
        <div className="mt-8 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setShown((n) => n + PAGE)}
            className="inline-flex h-12 items-center rounded-full border border-white/25 px-7 text-sm font-bold text-white transition-[border-color,background-color,transform] duration-200 hover:border-gold hover:bg-white/5 active:scale-[0.97]"
          >
            Carregar mais fotos
          </button>
          <p className="text-sm text-white/60" aria-live="polite">
            Mostrando {visible.length} de {photos.length}
          </p>
        </div>
      )}

      <dialog
        ref={dialog}
        aria-label="Foto ampliada"
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#05070d]/95 p-0 text-white backdrop:bg-black/70"
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        {current && (
          <div className="relative flex h-full flex-col">
            <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <p className="min-w-0 truncate text-sm text-white/80">
                {current.caption ?? "Vôlei Titans Araras"}
                {current.taken_on && <span className="ml-2 text-white/50">{formatDate(current.taken_on)}</span>}
              </p>
              <button
                type="button"
                onClick={close}
                aria-label="Fechar"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 transition-[background-color,transform] hover:bg-white/20 active:scale-95"
              >
                <X weight="bold" className="size-5" />
              </button>
            </div>
            <div className="relative min-h-0 flex-1" onClick={(e) => e.target === e.currentTarget && close()}>
              <GalleryImage
                key={current.id}
                src={current.url}
                alt={current.caption ?? "Foto do Titans"}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>
            {photos.length > 1 && (
              <div className="flex items-center justify-center gap-3 py-4">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Foto anterior"
                  className="grid size-12 place-items-center rounded-full bg-white/10 transition-[background-color,transform] hover:bg-white/20 active:scale-95"
                >
                  <CaretLeft weight="bold" className="size-5" />
                </button>
                <span className="min-w-16 text-center text-sm tabular-nums text-white/70">
                  {(index ?? 0) + 1} de {photos.length}
                </span>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Próxima foto"
                  className="grid size-12 place-items-center rounded-full bg-white/10 transition-[background-color,transform] hover:bg-white/20 active:scale-95"
                >
                  <CaretRight weight="bold" className="size-5" />
                </button>
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
