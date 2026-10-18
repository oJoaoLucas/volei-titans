import { cn } from "cn";
import { formatScore } from "@/lib/ficha/calculo";
import { formatMeasure } from "@/lib/ficha/medidas";

const WIDTH = 340;
const HEIGHT = 190;
const PAD = { top: 26, right: 18, bottom: 30, left: 26 };

/**
 * Evolução de um valor ao longo do tempo: nota de 0 a 10 (padrão) ou uma medida (peso, gordura...)
 * com a escala ajustada aos números. Os pontos ficam igualmente espaçados e cada um mostra o valor
 * escrito: no celular não existe "passar o mouse".
 */
export function LineChart({
  points,
  label,
  decimals,
  className,
}: {
  /** do mais antigo ao mais novo; value null = sem valor nesse ponto */
  points: { label: string; value: number | null }[];
  label: string;
  /** medida (escala automática) com essas casas decimais; sem isso, nota de 0 a 10 */
  decimals?: number;
  className?: string;
}) {
  const isScore = decimals === undefined;
  const fmt = (v: number | null) => (isScore ? formatScore(v) : formatMeasure(v, decimals));
  const values = points.map((p) => p.value).filter((v): v is number => v !== null);
  // medida: escala com folga em volta dos valores, para a variação aparecer
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 10;
  const pad = Math.max(1, (max - min) * 0.3);
  const lo = isScore ? 0 : Math.max(0, Math.floor(min - pad));
  const rawHi = isScore ? 10 : Math.ceil(max + pad);
  // faixa par: a linha do meio cai num número inteiro e no meio do gráfico
  const hi = (rawHi - lo) % 2 === 0 ? rawHi : rawHi + 1;
  const GRID = isScore ? [0, 5, 10] : [lo, (lo + hi) / 2, hi];
  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? plotW / 2 : (plotW * i) / (points.length - 1));
  const y = (v: number) => PAD.top + plotH - ((v - lo) / (hi - lo || 1)) * plotH;

  // a linha quebra onde falta nota, em vez de inventar um caminho entre os meses
  const segments: [number, number][][] = [];
  let open: [number, number][] = [];
  points.forEach((p, i) => {
    if (p.value === null) {
      if (open.length) segments.push(open);
      open = [];
    } else open.push([x(i), y(p.value)]);
  });
  if (open.length) segments.push(open);

  const description = `${label}: ${points.map((p) => `${p.label} ${fmt(p.value)}`).join(", ")}.`;
  // com muitos meses, só alguns rótulos embaixo para não encavalar
  const labelEvery = Math.ceil(points.length / 6);

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={description} className={cn("h-auto w-full", className)}>
      {GRID.map((g) => (
        <g key={g}>
          <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(g)} y2={y(g)} className={cn("stroke-border", g === GRID[0] ? "stroke-[1.5]" : "stroke-1")} />
          <text x={PAD.left - 8} y={y(g)} textAnchor="end" dominantBaseline="middle" className="fill-muted-foreground text-[11px]">
            {g}
          </text>
        </g>
      ))}

      {segments.map((seg, i) =>
        seg.length > 1 ? (
          <polyline
            key={i}
            points={seg.map((p) => p.join(",")).join(" ")}
            className="fill-none stroke-primary stroke-[2.5]"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : null
      )}

      {points.map((p, i) => (
        <g key={i}>
          {p.value !== null && (
            <>
              <circle cx={x(i)} cy={y(p.value)} r={4.5} className="fill-card stroke-primary stroke-[2.5]" />
              <text x={x(i)} y={y(p.value) - 11} textAnchor="middle" className="fill-foreground text-[12px] font-bold">
                {fmt(p.value)}
              </text>
            </>
          )}
          {(i % labelEvery === 0 || i === points.length - 1) && (
            <text x={x(i)} y={HEIGHT - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
              {p.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
