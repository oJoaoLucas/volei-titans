import type { ReactNode } from "react";
import { cn } from "cn";

/** Bloco branco sobre o fundo cinza: agrupa uma parte da tela com título e, se quiser, um atalho. */
export function Panel({
  title,
  action,
  className,
  children,
}: {
  title?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("min-w-0 rounded-2xl border border-border bg-card p-4 md:p-5", className)}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title && <h2 className="text-3xl">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
