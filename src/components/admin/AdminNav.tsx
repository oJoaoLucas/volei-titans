"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { NAV_GROUPS, type NavItem } from "@/components/admin/nav-items";
import { canAccess, type Role } from "@/lib/auth/roles";

/** pending = inscrições, trials = aulas experimentais novas, open = chamadas em andamento */
export type NavCounts = { pending: number; trials: number; open: number };

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/**
 * Lista de páginas do painel, usada na barra lateral (computador) e no menu do celular.
 * Na barra lateral um marcador branco desliza até a página aberta (só transform, 220ms).
 */
export function AdminNav({
  counts,
  role,
  variant,
  onNavigate,
}: {
  counts: NavCounts;
  /** papel do login: o menu mostra só o que ele pode abrir */
  role: Role;
  variant: "sidebar" | "drawer";
  /** avisa quando alguém toca numa página (o menu do celular usa para fechar) */
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const rootRef = useRef<HTMLElement>(null);
  const [marker, setMarker] = useState<{ y: number; h: number } | null>(null);
  const [animate, setAnimate] = useState(false);
  const sidebar = variant === "sidebar";

  useLayoutEffect(() => {
    if (!sidebar) return;
    const active = rootRef.current?.querySelector<HTMLElement>("[data-active='true']");
    if (!active) {
      setMarker(null);
      return;
    }
    setMarker({ y: active.offsetTop, h: active.offsetHeight });
    // a primeira posição aparece direto; só as trocas seguintes deslizam
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(id);
  }, [pathname, sidebar]);

  return (
    <nav
      ref={rootRef}
      aria-label="Principal"
      className={cn("relative flex flex-col", sidebar ? "gap-0.5" : "gap-1")}
    >
      {sidebar && marker && (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 rounded-xl bg-white",
            animate && "transition-transform duration-[220ms] ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none"
          )}
          style={{ height: marker.h, transform: `translateY(${marker.y}px)` }}
        />
      )}
      {NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => canAccess(role, i.href)) })).filter((g) => g.items.length > 0).map((group, index) => (
        <div key={group.label ?? "main"} className={cn("flex flex-col", sidebar ? "gap-0.5" : "gap-1", index > 0 && "mt-4")}>
          {group.label && (
            <p className="px-3.5 pb-1 text-xs font-bold tracking-wider text-header-foreground/60 uppercase">{group.label}</p>
          )}
          {group.items.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item);
            const count = item.badge ? counts[item.badge] : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                data-active={active}
                aria-current={active ? "page" : undefined}
                onClick={onNavigate}
                className={cn(
                  "relative z-10 flex items-center gap-2.5 rounded-xl px-3 font-semibold transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-gold",
                  sidebar ? "min-h-10 text-sm" : "min-h-11 text-base",
                  active
                    ? sidebar
                      ? "text-header"
                      : "bg-white text-header"
                    : "text-header-foreground/85 hover:bg-white/10 hover:text-header-foreground"
                )}
              >
                <Icon className={sidebar ? "size-5" : "size-6"} weight={active ? "fill" : "regular"} />
                <span className="flex-1 truncate">{item.label}</span>
                {count > 0 && (
                  <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-gold-foreground">{count}</span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
