"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { ImageSquare } from "@phosphor-icons/react/dist/ssr";

/** Se a otimização expirar, tenta uma vez a foto pública, sem mudar o acesso ao banco. */
export function GalleryImage(props: ImageProps) {
  const [attempt, setAttempt] = useState<"optimized" | "original" | "failed">("optimized");

  if (attempt === "failed") {
    return (
      <span
        role="img"
        aria-label={`Foto indisponível: ${props.alt}`}
        className={`flex items-center justify-center bg-[#0f1730] p-6 text-center text-white/80 ${props.fill ? "absolute inset-0" : "w-full"}`}
        style={props.fill ? undefined : { aspectRatio: `${props.width} / ${props.height}` }}
      >
        <span className="flex flex-col items-center gap-2">
          <ImageSquare aria-hidden="true" className="size-7 text-gold" />
          <span className="text-sm">Foto indisponível no momento.</span>
        </span>
      </span>
    );
  }

  return (
    <Image
      {...props}
      alt={props.alt}
      unoptimized={attempt === "original"}
      onError={() => setAttempt(attempt === "optimized" ? "original" : "failed")}
    />
  );
}
