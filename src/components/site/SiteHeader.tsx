"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, List, X } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/Logo";
import { CTA } from "@/lib/site/content";
import { cn } from "cn";

const LINKS = [
  { href: "/#quem-somos", label: "Quem somos" },
  { href: "/#turmas", label: "Turmas" },
  { href: "/galeria", label: "Galeria" },
  { href: "/#onde", label: "Onde treinamos" },
  { href: "/#contato", label: "Fale conosco" },
];

/** Topo fixo: transparente sobre o hero, sólido depois que a página rola. No celular vira menu. */
export function SiteHeader({ solid = false }: { solid?: boolean }) {
  const [stuck, setStuck] = useState(solid);
  const [open, setOpen] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  // IntersectionObserver em vez de ouvir o scroll: nenhum trabalho por quadro
  useEffect(() => {
    if (solid) return;
    const target = sentinel.current;
    if (!target) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), { rootMargin: "24px 0px 0px 0px" });
    io.observe(target);
    return () => io.disconnect();
  }, [solid]);

  // menu aberto: trava a rolagem, tira o fundo da ordem de foco e fecha no Esc
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const background = Array.from(document.querySelectorAll<HTMLElement>("main, footer"));
    background.forEach((el) => (el.inert = true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      background.forEach((el) => (el.inert = false));
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const close = () => desktop.matches && setOpen(false);
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);

  const filled = stuck || open;

  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="absolute top-0 h-px w-full" />
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-40 border-b transition-[background-color,border-color,height,box-shadow] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]",
          filled
            ? "h-16 border-white/10 bg-[#0a0d19]/95 shadow-[0_12px_32px_rgb(0_0_0/0.35)] backdrop-blur-md"
            : "h-[4.5rem] border-transparent bg-transparent"
        )}
      >
        <div className="mx-auto flex h-full w-full max-w-[1320px] items-center gap-6 px-4 sm:px-6 lg:px-10">
          <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Vôlei Titans Araras, ir para o início" onClick={() => setOpen(false)}>
            <Logo size={filled ? 38 : 44} className="transition-[width,height] duration-300" />
            <span className="font-heading text-[1.55rem] leading-none tracking-wide text-white">
              Titans <span className="text-gold">Araras</span>
            </span>
          </Link>

          <nav aria-label="Seções do site" className="ml-auto hidden items-center gap-5 lg:flex">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="group relative py-1 text-[0.8rem] font-semibold text-white/75 transition-colors duration-200 hover:text-white"
              >
                {l.label}
                <span className="absolute inset-x-0 -bottom-0.5 h-0.5 origin-left scale-x-0 bg-gold transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-x-100" />
              </Link>
            ))}
          </nav>

          <Link
            href={CTA.trial.href}
            className="hidden h-10 items-center gap-2 rounded-full bg-gold px-5 text-[0.78rem] font-bold text-[#0a0d19] transition-[transform,background-color] duration-200 ease-out hover:bg-[#f5c95c] active:scale-[0.97] xl:inline-flex"
          >
            {CTA.trial.label}
            <ArrowRight weight="bold" className="size-4" />
          </Link>

          <button
            ref={menuButton}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="menu-site"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            className="ml-auto grid size-11 place-items-center rounded-full text-white transition-transform active:scale-95 lg:hidden"
          >
            {open ? <X className="size-7" /> : <List className="size-7" />}
          </button>
        </div>
      </header>

      {open && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Fechar menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 top-16 z-30 bg-black/60 backdrop-blur-[2px] lg:hidden"
        />
      )}
      <div
        id="menu-site"
        className={cn(
          "fixed inset-x-0 top-16 z-40 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-b border-white/10 bg-[#0a0d19] px-4 pb-8 sm:px-6 lg:hidden",
          "transition-[opacity,translate,display] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] transition-discrete starting:-translate-y-2.5 starting:opacity-0 motion-reduce:transition-none",
          open ? "block translate-y-0 opacity-100" : "hidden -translate-y-2.5 opacity-0"
        )}
      >
        <nav aria-label="Seções do site" className="flex flex-col">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="border-b border-white/10 py-4 font-heading text-3xl tracking-wide text-white/85 transition-colors hover:text-gold"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <Link
          href={CTA.trial.href}
          onClick={() => setOpen(false)}
          className="mt-6 flex h-14 items-center justify-center gap-2 rounded-full bg-gold font-bold text-[#0a0d19]"
        >
          {CTA.trial.label}
          <ArrowRight weight="bold" className="size-5" />
        </Link>
      </div>
    </>
  );
}
