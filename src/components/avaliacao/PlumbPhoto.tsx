/* eslint-disable @next/next/no-img-element -- link assinado e temporário do bucket privado: o otimizador de imagem do Next não serve aqui */
import { cn } from "cn";

/**
 * Foto de postura com a linha de prumo (vertical, no centro) e a linha do chão por cima, para conferir o
 * enquadramento e comparar avaliações com o mesmo ângulo. É só referência visual, não diagnóstico.
 */
export function PlumbPhoto({ src, alt, lines = true, className }: { src: string; alt: string; lines?: boolean; className?: string }) {
  return (
    <div className={cn("relative aspect-[3/4] overflow-hidden rounded-xl bg-black", className)}>
      <img src={src} alt={alt} className="size-full object-contain" loading="lazy" />
      {lines && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-gold/80" />
          <div className="absolute inset-x-0 bottom-[6%] h-px bg-gold/80" />
        </div>
      )}
    </div>
  );
}
