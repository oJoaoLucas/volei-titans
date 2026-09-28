"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Users, CalendarCheck, Wallet, Menu } from "lucide-react";
import { cn } from "cn";

const ITEMS = [
  { href: "/admin", label: "Início", icon: Home, exact: true },
  { href: "/admin/atletas", label: "Atletas", icon: Users },
  { href: "/admin/treinos", label: "Treinos", icon: CalendarCheck },
  { href: "/admin/mensalidades", label: "Mensalidades", icon: Wallet },
  { href: "/admin/mais", label: "Mais", icon: Menu },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
      aria-label="Navegação principal"
    >
      <ul className="mx-auto flex max-w-2xl">
        {ITEMS.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-xs font-bold",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className="size-6" strokeWidth={active ? 2.5 : 2} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
