import { cn } from "cn";

export type RadarSeries = {
  kind: "atual" | "anterior" | "grupo";
  label: string;
  /** eixo -> nota de 0 a 10 (null = sem nota: o ponto some e o polígono liga os vizinhos) */
  values: Record<string, number | null>;
};

// cores pelos tokens do tema: atual em azul cheio, anterior e média do grupo só em linha
const STYLE: Record<RadarSeries["kind"], { stroke: string; fill: string; dash?: string; dot: string }> = {
  atual: { stroke: "stroke-primary", fill: "fill-primary/15", dot: "fill-primary" },
  anterior: { stroke: "stroke-muted-foreground", fill: "fill-none", dash: "5 4", dot: "fill-muted-foreground" },
  grupo: { stroke: "stroke-gold-text", fill: "fill-none", dash: "2 4", dot: "fill-gold-text" },
};

const SIZE = 320;
const CENTER = SIZE / 2;
const RADIUS = 92; // sobra espaço em volta para os nomes dos fundamentos ("Recepção" na direita cabe em 320)
const RINGS = [2, 4, 6, 8, 10];

function point(index: number, total: number, value: number): [number, number] {
  // primeiro eixo apontando pra cima, seguindo no sentido do relógio
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  const r = (value / 10) * RADIUS;
  return [CENTER + r * Math.cos(angle), CENTER + r * Math.sin(angle)];
}

/**
 * Radar de 0 a 10, um eixo por fundamento, até três camadas (atual, anterior, média do grupo).
 * SVG puro, sem JS no navegador, no mesmo espírito do Donut.tsx.
 */
export function RadarChart({
  axes,
  series,
  className,
}: {
  axes: { key: string; label: string }[];
  series: RadarSeries[];
  className?: string;
}) {
  const total = axes.length;
  const current = series.find((s) => s.kind === "atual");
  const description = current
    ? `Notas de 0 a 10: ${axes.map((a) => `${a.label} ${current.values[a.key] ?? "sem nota"}`).join(", ")}.`
    : "Gráfico de radar das notas por fundamento.";

  return (
    // corta a sobra de cima e de baixo: os nomes ocupam de ~y=40 a ~y=270
    <svg viewBox={`0 34 ${SIZE} ${SIZE - 66}`} role="img" aria-label={description} className={cn("h-auto w-full max-w-sm", className)}>
      {/* anéis de 2 em 2 pontos */}
      {RINGS.map((ring) => (
        <polygon
          key={ring}
          points={axes.map((_, i) => point(i, total, ring).join(",")).join(" ")}
          className={cn("fill-none stroke-border", ring === 10 ? "stroke-[1.5]" : "stroke-1")}
        />
      ))}
      {axes.map((axis, i) => {
        const [x, y] = point(i, total, 10);
        return <line key={axis.key} x1={CENTER} y1={CENTER} x2={x} y2={y} className="stroke-border stroke-1" />;
      })}
      <text x={CENTER + 4} y={CENTER - (RADIUS / 2) + 4} className="fill-muted-foreground text-[10px]">
        5
      </text>
      <text x={CENTER + 4} y={CENTER - RADIUS + 4} className="fill-muted-foreground text-[10px]">
        10
      </text>

      {/* desenha de trás pra frente: grupo, anterior e, por cima, a atual */}
      {[...series]
        .sort((a, b) => ["grupo", "anterior", "atual"].indexOf(a.kind) - ["grupo", "anterior", "atual"].indexOf(b.kind))
        .map((s) => {
          const style = STYLE[s.kind];
          const pts = axes
            .map((axis, i) => {
              const v = s.values[axis.key];
              return v == null ? null : point(i, total, v);
            })
            .filter((p): p is [number, number] => p !== null);
          if (pts.length === 0) return null;
          return (
            <g key={s.kind}>
              {pts.length > 1 && (
                <polygon
                  points={pts.map((p) => p.join(",")).join(" ")}
                  strokeDasharray={style.dash}
                  strokeLinejoin="round"
                  className={cn(style.fill, style.stroke, s.kind === "atual" ? "stroke-[2.5]" : "stroke-2")}
                />
              )}
              {s.kind === "atual" && pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3.5} className={style.dot} />)}
            </g>
          );
        })}

      {axes.map((axis, i) => {
        const [x, y] = point(i, total, 11.8);
        const anchor = Math.abs(x - CENTER) < 6 ? "middle" : x > CENTER ? "start" : "end";
        const missing = current && current.values[axis.key] == null;
        return (
          <text
            key={axis.key}
            x={x}
            y={y}
            textAnchor={anchor}
            dominantBaseline="middle"
            className={cn("text-[13px] font-semibold", missing ? "fill-muted-foreground" : "fill-foreground")}
          >
            {axis.label}
          </text>
        );
      })}
    </svg>
  );
}

/** Legenda das camadas do radar (fica fora do SVG para quebrar linha no celular). */
export function RadarLegend({ series }: { series: RadarSeries[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      {series.map((s) => (
        <li key={s.kind} className="flex items-center gap-2">
          <svg width="22" height="10" aria-hidden className="shrink-0">
            <line x1="1" y1="5" x2="21" y2="5" strokeDasharray={STYLE[s.kind].dash} className={cn(STYLE[s.kind].stroke, "stroke-[2.5]")} />
          </svg>
          {s.label}
        </li>
      ))}
    </ul>
  );
}
