"use client";

import { useEffect, useState } from "react";
import { WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { SITE, WHATSAPP_MESSAGES, whatsappHref } from "@/lib/site/content";

/**
 * Botão flutuante do WhatsApp. Aparece depois do hero (lá em cima o botão já está na tela)
 * e some no rodapé, onde o contato aparece por extenso.
 */
export function WhatsFloat() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("inicio");
    const footer = document.querySelector("footer");
    let pastHero = !hero;
    let atFooter = false;
    const update = () => setVisible(pastHero && !atFooter);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === hero) pastHero = !e.isIntersecting;
        if (e.target === footer) atFooter = e.isIntersecting;
      }
      update();
    });
    if (hero) io.observe(hero);
    if (footer) io.observe(footer);
    update();
    return () => io.disconnect();
  }, []);

  return (
    <a
      href={whatsappHref(WHATSAPP_MESSAGES.general)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Falar no WhatsApp com ${SITE.whatsapp.contact}`}
      tabIndex={visible ? undefined : -1}
      aria-hidden={visible ? undefined : true}
      className={cn(
        "fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex size-12 items-center justify-center gap-2 rounded-full bg-[#1a7d44] font-bold text-white shadow-[0_12px_30px_rgb(0_0_0/0.35)] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-[#156a39] active:scale-[0.97] motion-reduce:transition-none sm:right-6 sm:bottom-6 sm:h-14 sm:w-auto sm:pr-5 sm:pl-4",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
      )}
    >
      <WhatsappLogo weight="fill" className="size-7" />
      <span className="hidden text-sm sm:inline">WhatsApp</span>
    </a>
  );
}
