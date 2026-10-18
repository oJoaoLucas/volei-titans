import { cn } from "cn";
import { formatScore } from "@/lib/ficha/calculo";

const WIDTH = 340;
const HEIGHT = 190;
const PAD = { top: 26, right: 18, bottom: 30, left: 26 };
const GRID = [0, 5, 10];

/**
 * Evolução de uma nota (0 a 10) ao longo dos meses. Os pontos ficam igualmente espaçados (um por mês
 * avaliado) e cada um mostra a nota escrita: no celular não existe "passar o mouse".
 */
export function LineChart({
  points,
  label,
  className,
}: {
  /** do mais antigo ao mais novo; value null = mês avaliado sem nota nesse fundamento */
  points: { label: string; value: number | null }[];
  label: string;
  className?: string;
}) {
  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? plotW / 2 : (plotW * i) / (points.length - 1));
  const y = (v: number) => PAD.top + plotH - (v / 10) * plotH;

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

  const description = `${label} por mês: ${points.map((p) => `${p.label} ${formatScore(p.value)}`).join(", ")}.`;
  // com muitos meses, só alguns rótulos embaixo para não encavalar
  const labelEvery = Math.ceil(points.length / 6);

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={description} className={cn("h-auto w-full", className)}>
      {GRID.map((g) => (
        <g key={g}>
          <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(g)} y2={y(g)} className={cn("stroke-border", g === 0 ? "stroke-[1.5]" : "stroke-1")} />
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
                {formatScore(p.value)}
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
