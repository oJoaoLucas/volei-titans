import { cn } from "cn";

type Segment = { value: number; className: string };

/** Gráfico de rosca simples (SVG), no estilo do resumo do mês do Moedin.IA. */
export function Donut({
  segments,
  size = 176,
  stroke = 18,
  center,
  className,
}: {
  segments: Segment[];
  size?: number;
  stroke?: number;
  /** texto do meio: a fonte encolhe até o valor caber dentro do buraco, sem tocar no anel */
  center?: { value: string; label: string };
  className?: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  // o buraco da rosca é um círculo de (size - 2*stroke); deixa uma folga de 12px de cada lado
  const usable = size - 2 * stroke - 24;
  const CHAR_EM = 0.38; // largura média de um caractere da Bebas Neue, em em
  const valueFont = center ? Math.min(40, Math.floor(usable / (center.value.length * CHAR_EM))) : 0;

  return (
    <div className={cn("relative", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-secondary" />
        {total > 0 &&
          segments
            .filter((s) => s.value > 0)
            .map((s, i) => {
              const length = (s.value / total) * circumference;
              const gap = segments.filter((x) => x.value > 0).length > 1 ? 3 : 0;
              const el = (
                <circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  strokeWidth={stroke}
                  strokeDasharray={`${Math.max(length - gap, 0)} ${circumference}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                  className={s.className}
                />
              );
              offset += length;
              return el;
            })}
      </svg>
      {center && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span
            className="font-heading leading-none whitespace-nowrap"
            style={{ fontSize: valueFont }}
          >
            {center.value}
          </span>
          <span className="mt-1.5 text-xs font-semibold text-muted-foreground">{center.label}</span>
        </div>
      )}
    </div>
  );
}
