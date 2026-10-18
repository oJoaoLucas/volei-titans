import Image from "next/image";
import { cn } from "cn";

const ASPECT_RATIO = 1187 / 1325; // dimensões reais de logo-titans.png

/** Brasão oficial (mascote arara) — /public/logo-titans.png. */
/** `priority` baixa o logo antes do resto: ligado por padrão (quase sempre está no topo da tela). */
export function Logo({ className, size = 40, priority = true }: { className?: string; size?: number; priority?: boolean }) {
  return (
    <Image
      src="/logo-titans.png"
      alt="Titans Araras"
      width={size}
      height={Math.round(size * ASPECT_RATIO)}
      priority={priority}
      className={cn("shrink-0 object-contain", className)}
    />
  );
}
