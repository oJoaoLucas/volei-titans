import Image from "next/image";
import { cn } from "cn";

const ASPECT_RATIO = 1187 / 1325; // dimensões reais de logo-titans.png

/** Brasão oficial (mascote arara) — /public/logo-titans.png. */
export function Logo({ className, size = 40 }: { className?: string; size?: number }) {
  return (
    <Image
      src="/logo-titans.png"
      alt="Titans Araras"
      width={size}
      height={Math.round(size * ASPECT_RATIO)}
      priority
      className={cn("shrink-0 object-contain", className)}
    />
  );
}
