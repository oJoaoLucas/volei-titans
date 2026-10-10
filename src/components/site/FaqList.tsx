"use client";

import { useState } from "react";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";

/** Perguntas frequentes em sanfona. A primeira já vem aberta. */
export function FaqList({ items }: { items: readonly { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="border-b border-[#d5d9e3]">
      {items.map((item, i) => {
        const active = open === i;
        return (
          <div key={item.q} className="border-t border-[#d5d9e3]">
            <h3 className="font-sans text-base tracking-normal">
              <button
                type="button"
                onClick={() => setOpen(active ? null : i)}
                aria-expanded={active}
                aria-controls={`faq-${i}`}
                className="flex w-full items-center justify-between gap-6 py-5 text-left text-[1.02rem] font-bold text-[#0a0d19] transition-colors duration-200 hover:text-[#004dc5]"
              >
                {item.q}
                <span
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full border transition-[transform,background-color,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                    active ? "rotate-45 border-[#001854] bg-[#001854] text-white" : "border-[#c9cfdc] text-[#001854]"
                  )}
                  aria-hidden="true"
                >
                  <Plus weight="bold" className="size-4" />
                </span>
              </button>
            </h3>
            <div
              id={`faq-${i}`}
              inert={!active}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-[240ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                active ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <p className="max-w-[62ch] pb-6 leading-relaxed text-[#3d4559]">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
