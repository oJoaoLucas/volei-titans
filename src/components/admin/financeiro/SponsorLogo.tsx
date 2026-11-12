import { cn } from "cn";
import { initials } from "@/lib/utils/format";

/** Logo do patrocinador; sem logo, as iniciais num quadrado. `url` vem de financeFileUrls (link temporário). */
export function SponsorLogo({ name, url, className }: { name: string; url?: string | null; className?: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element -- link temporário assinado do armazenamento privado
    <img src={url} alt={`Logo de ${name}`} className={cn("shrink-0 rounded-xl border border-border bg-white object-contain p-1", className)} />
  ) : (
    <span
      aria-hidden="true"
      className={cn("flex shrink-0 items-center justify-center rounded-xl bg-secondary font-heading text-xl text-secondary-foreground", className)}
    >
      {initials(name)}
    </span>
  );
}
