"use client";

import { useState } from "react";
import Link from "next/link";
import { Dialog as DialogPrimitive } from "radix-ui";
import { List, SignOut, X } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/Logo";
import { logoutAction } from "@/app/admin/actions";
import { AdminNav, type NavCounts } from "@/components/admin/AdminNav";
import { ROLE_LABEL, type Role } from "@/lib/auth/roles";

/** Topo do celular e do tablet (abaixo de 1000px): marca + menu lateral que abre pela direita. */
export function AdminHeader({ counts, role }: { counts: NavCounts; role: Role }) {
  const [open, setOpen] = useState(false);

  const total = counts.pending + counts.trials + counts.open;

  return (
    <header className="sticky top-0 z-30 bg-header text-header-foreground min-[1000px]:hidden">
      <div className="flex h-16 items-center justify-between gap-4 px-4 md:px-6">
        <Link href="/admin" className="flex min-h-10 items-center gap-2.5" aria-label="Ir para o início">
          <Logo size={44} />
          <span className="font-heading text-[1.6rem] leading-none tracking-wide whitespace-nowrap">Titans Araras</span>
        </Link>

        <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
          <DialogPrimitive.Trigger asChild>
            <button
              type="button"
              className="relative flex size-10 items-center justify-center rounded-full bg-white/10 transition-transform duration-150 outline-none focus-visible:ring-2 focus-visible:ring-gold active:scale-95"
              aria-label={total > 0 ? `Abrir menu, ${total} pendentes` : "Abrir menu"}
            >
              <List className="size-7" weight="bold" />
              {total > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-gold px-1 text-xs font-bold text-gold-foreground">
                  {total}
                </span>
              )}
            </button>
          </DialogPrimitive.Trigger>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-black/50 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
            <DialogPrimitive.Content
              aria-describedby={undefined}
              className="fixed inset-y-0 right-0 z-50 flex w-[88vw] max-w-sm flex-col bg-header text-header-foreground shadow-2xl duration-200 data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right"
            >
              <div className="flex h-16 shrink-0 items-center justify-between px-4">
                <DialogPrimitive.Title className="font-heading text-xl tracking-wide">Menu</DialogPrimitive.Title>
                <DialogPrimitive.Close
                  className="flex size-10 items-center justify-center rounded-full bg-white/10 outline-none focus-visible:ring-2 focus-visible:ring-gold"
                  aria-label="Fechar menu"
                >
                  <X className="size-6" weight="bold" />
                </DialogPrimitive.Close>
              </div>

              <div className="flex-1 overflow-y-auto px-3 pb-4">
                <AdminNav counts={counts} role={role} variant="drawer" onNavigate={() => setOpen(false)} />
                <p className="mt-4 px-3.5 text-sm text-header-foreground/60">Entrou como <strong className="text-header-foreground/85">{ROLE_LABEL[role]}</strong></p>
              </div>

              <form action={logoutAction} className="border-t border-white/15 p-3">
                <button
                  type="submit"
                  className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 text-base font-semibold outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-gold"
                >
                  <SignOut className="size-6" /> Sair
                </button>
              </form>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      </div>
    </header>
  );
}
