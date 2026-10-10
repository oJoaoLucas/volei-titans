"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Revela um bloco quando ele entra na tela. O HTML nasce visível (sem JS ou antes de hidratar o
 * conteúdo continua legível): depois de hidratar, só o que está abaixo da dobra é escondido, e o
 * IntersectionObserver o solta. A animação em si é CSS (`[data-reveal]` em globals.css), que já
 * respeita `prefers-reduced-motion`.
 * `from` escolhe o gesto: subir (padrão), vir do lado, abrir como cortina (clip-path) ou "none"
 * (não move o bloco; só avisa os filhos, via `[data-revealed]`, de que entraram na tela).
 */
export function Reveal({
  children,
  className,
  delay = 0,
  from = "up",
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  from?: "up" | "left" | "right" | "curtain" | "none";
  as?: "div" | "li" | "figure" | "article";
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top <= window.innerHeight) return; // já na tela: fica parado

    el.style.setProperty("--reveal-delay", `${delay}s`);
    el.dataset.reveal = from;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.revealed = "";
        io.disconnect();
      },
      { threshold: 0.18, rootMargin: "0px 0px -40px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [delay, from]);

  // o ref serve para qualquer uma das tags; o tipo fica como div só para o JSX
  const Element = Tag as "div";
  return (
    <Element ref={ref} className={className}>
      {children}
    </Element>
  );
}
