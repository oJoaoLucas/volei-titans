"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { CaretDown, List, SignOut, X } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { Logo } from "@/components/brand/Logo";
import { logoutAction } from "@/app/admin/actions";
import { PRIMARY_NAV, SECONDARY_NAV } from "@/components/admin/nav-items";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export type NavCounts = { pending: number; trials: number };

export function AdminHeader({ counts }: { counts: NavCounts }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // fecha o menu do celular ao trocar de tela
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-30 bg-header text-header-foreground">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
        <Link href="/admin" className="flex items-center gap-2.5" aria-label="Ir para o início">
          <Logo size={48} />
          <span className="font-heading text-[1.7rem] leading-none tracking-wide whitespace-nowrap">Titans Araras</span>
        </Link>

        {/* Menu de computador */}
        <nav className="hidden items-center gap-1 xl:flex" aria-label="Principal">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href, "exact" in item ? item.exact : false);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex items-center gap-2 rounded-pill px-3.5 py-2 text-sm font-semibold transition-colors",
                  active ? "bg-white text-header" : "text-header-foreground/85 hover:bg-white/10"
                )}
              >
                <Icon className="size-5" weight={active ? "fill" : "regular"} />
                {item.label}
                {"badge" in item && counts[item.badge] > 0 && (
                  <span className="rounded-full bg-gold px-1.5 text-xs font-bold text-gold-foreground">
                    {counts[item.badge]}
                  </span>
                )}
              </Link>
            );
          })}

          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-1 rounded-pill px-3.5 py-2 text-sm font-semibold text-header-foreground/85 outline-none hover:bg-white/10">
              Mais <CaretDown className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52">
              {SECONDARY_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <DropdownMenuItem key={item.href} asChild>
                    <Link href={item.href} className="flex items-center gap-2.5 py-2 text-base">
                      <Icon className="size-5 text-primary" weight="duotone" />
                      {item.label}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
              <form action={logoutAction}>
                <DropdownMenuItem asChild>
                  <button type="submit" className="flex w-full items-center gap-2.5 py-2 text-base text-destructive">
                    <SignOut className="size-5" /> Sair
                  </button>
                </DropdownMenuItem>
              </form>
            </DropdownMenuContent>
          </DropdownMenu>
        </nav>

        {/* Menu sanduíche (celular e tablet) */}
        <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
          <DialogPrimitive.Trigger asChild>
            <button
              type="button"
              className="flex size-12 items-center justify-center rounded-full bg-white/10 xl:hidden"
              aria-label="Abrir menu"
            >
              <List className="size-7" weight="bold" />
            </button>
          </DialogPrimitive.Trigger>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/50 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
            <DialogPrimitive.Content
              aria-describedby={undefined}
              className="fixed inset-y-0 right-0 z-50 flex w-[88vw] max-w-sm flex-col bg-header text-header-foreground shadow-2xl duration-200 data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right"
            >
              <div className="flex h-16 items-center justify-between px-4">
                <DialogPrimitive.Title className="font-heading text-3xl tracking-wide">Menu</DialogPrimitive.Title>
                <DialogPrimitive.Close
                  className="flex size-12 items-center justify-center rounded-full bg-white/10"
                  aria-label="Fechar menu"
                >
                  <X className="size-6" weight="bold" />
                </DialogPrimitive.Close>
              </div>

              <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-4" aria-label="Menu">
                {PRIMARY_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(pathname, item.href, "exact" in item ? item.exact : false);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex min-h-14 items-center gap-3.5 rounded-2xl px-4 text-lg font-semibold",
                        active ? "bg-gold text-gold-foreground" : "hover:bg-white/10"
                      )}
                    >
                      <Icon className="size-7" weight={active ? "fill" : "duotone"} />
                      <span className="flex-1">{item.label}</span>
                      {"badge" in item && counts[item.badge] > 0 && (
                        <span className="rounded-full bg-gold px-2.5 py-0.5 text-sm font-bold text-gold-foreground">
                          {counts[item.badge]}
                        </span>
                      )}
                    </Link>
                  );
                })}

                <div className="my-2 h-px bg-white/15" />

                {SECONDARY_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex min-h-12 items-center gap-3.5 rounded-2xl px-4 text-base font-medium text-header-foreground/90",
                        active ? "bg-white/15" : "hover:bg-white/10"
                      )}
                    >
                      <Icon className="size-6" weight="duotone" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              <form action={logoutAction} className="border-t border-white/15 p-3">
                <button
                  type="submit"
                  className="flex min-h-14 w-full items-center gap-3.5 rounded-2xl px-4 text-lg font-semibold hover:bg-white/10"
                >
                  <SignOut className="size-7" weight="duotone" /> Sair
                </button>
              </form>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      </div>
    </header>
  );
}
