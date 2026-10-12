import { cn } from "cn";

/**
 * Logo do WhatsApp em uma cor só: o desenho vem de /site/whatsapp-logo.webp (só o canal alfa
 * importa) e a cor é a do texto ao redor (`currentColor`). Então "muda a cor" = mudar o `text-*`.
 * Aceita `weight` só para trocar de lugar com os ícones Phosphor sem mexer em quem o usa.
 */
export function WhatsappMark({ className }: { className?: string; weight?: string }) {
  const mask = "url(/site/whatsapp-logo.webp) center / contain no-repeat";
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block shrink-0 bg-current", className)}
      style={{ WebkitMask: mask, mask }}
    />
  );
}
