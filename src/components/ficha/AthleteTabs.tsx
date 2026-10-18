import Link from "next/link";
import { cn } from "cn";

/**
 * Abas do perfil do atleta. Cada aba é um endereço (dá pra mandar o link e o voltar do navegador funciona);
 * o `voltar` da lista vai junto para o "Voltar para a lista" continuar levando aos filtros de antes.
 */
export function AthleteTabs({ athleteId, active, voltar }: { athleteId: string; active: "cadastro" | "ficha"; voltar?: string }) {
  const query = voltar && voltar !== "/admin/atletas" ? `?voltar=${encodeURIComponent(voltar)}` : "";
  const tabs = [
    { key: "cadastro", label: "Cadastro", href: `/admin/atletas/${athleteId}${query}` },
    { key: "ficha", label: "Ficha técnica", href: `/admin/atletas/${athleteId}/ficha${query}` },
  ] as const;

  return (
    <nav aria-label="Partes do perfil" className="flex w-full gap-1 rounded-pill bg-secondary p-1 sm:w-fit">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={active === tab.key ? "page" : undefined}
          className={cn(
            "flex h-11 flex-1 items-center justify-center rounded-pill px-3 font-bold whitespace-nowrap transition-colors duration-150 sm:flex-none sm:px-5",
            active === tab.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
