import { cn } from "cn";

/** Bloco de carregamento com brilho deslizando. Decorativo: quem lê a tela ouve só "Carregando". */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("skeleton rounded-lg", className)} />;
}

/** Cabeçalho de página (título + linha de apoio) em skeleton. */
export function SkeletonHeader() {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-10 w-2/3 max-w-sm" />
      <Skeleton className="h-5 w-1/2 max-w-xs rounded" />
    </div>
  );
}

/** Lista de linhas com avatar, como Atletas, Mensalidades e Histórico. */
export function SkeletonRows({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-3/5" />
            <Skeleton className="h-4 w-2/5 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5" role="status" aria-live="polite" aria-label="Carregando">
      {children}
      <span className="sr-only">Carregando...</span>
    </div>
  );
}
