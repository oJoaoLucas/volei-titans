"use client";

import { useState } from "react";
import { PlumbPhoto } from "@/components/avaliacao/PlumbPhoto";

export type PhotoSet = { id: string; label: string; photos: Record<string, string> };

const KINDS: [string, string][] = [["frente", "Frente"], ["perfil", "Perfil"], ["costas", "Costas"]];

/**
 * Fotos de duas avaliações lado a lado (mesmo ângulo), com a linha de prumo por cima.
 * É registro de evolução, não avaliação de postura: nada de rótulo de "postura ruim".
 */
export function PhotoCompare({ sets }: { sets: PhotoSet[] }) {
  const withPhotos = sets.filter((s) => Object.keys(s.photos).length > 0);
  const [left, setLeft] = useState(withPhotos[withPhotos.length - 1]?.id ?? "");
  const [right, setRight] = useState(withPhotos[0]?.id ?? "");
  const [lines, setLines] = useState(true);
  if (withPhotos.length === 0) return <p className="text-sm text-muted-foreground">Ainda não tem foto de postura.</p>;
  const L = withPhotos.find((s) => s.id === left) ?? withPhotos[0];
  const R = withPhotos.find((s) => s.id === right) ?? withPhotos[0];
  // uma avaliação só (ou a mesma dos dois lados): mostra a foto uma vez
  const single = L.id === R.id;
  const select = (value: string, onChange: (v: string) => void) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-10 min-w-0 flex-1 rounded-field border border-input bg-card px-2 text-sm">
      {/* ano com 2 dígitos no seletor: no celular a data inteira não cabe */}
      {withPhotos.map((s) => <option key={s.id} value={s.id}>{s.label.replace(/\/\d{2}(\d{2})$/, "/$1")}</option>)}
    </select>
  );

  return (
    <div className="flex flex-col gap-3">
      {withPhotos.length > 1 && (
        <div className="flex items-center gap-2">
          {select(left, setLeft)}
          <span className="text-xs text-muted-foreground">×</span>
          {select(right, setRight)}
        </div>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={lines} onChange={(e) => setLines(e.target.checked)} className="size-4" /> Linha de prumo e do chão
      </label>
      {KINDS.map(([k, name]) => (L.photos[k] || R.photos[k]) && (
        <div key={k}>
          <p className="mb-1 text-sm font-bold">{name}</p>
          <div className={single ? "mx-auto w-full max-w-60" : "grid grid-cols-2 gap-2"}>
            {(single ? [L] : [L, R]).map((s, i) => (
              <div key={i} className="flex flex-col gap-1">
                {s.photos[k] ? <PlumbPhoto src={s.photos[k]} alt={`${name}, ${s.label}`} lines={lines} /> : <div className="flex aspect-[3/4] items-center justify-center rounded-xl bg-secondary text-xs text-muted-foreground">Sem foto</div>}
                <span className="text-center text-xs text-muted-foreground">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">A foto é registro da evolução, não exame de postura.</p>
    </div>
  );
}
