import { fmt, indicatorMeta, SKILLS, type Indicators } from "@/lib/avaliacao/protocolo";

export type HistoryPoint = { label: string; indicators: Indicators };

/** Indicadores que viram gráfico de linha (na ordem em que aparecem). */
export const CHART_KEYS = [
  "salto_ataque", "salto_bloqueio", "cmj", "agility_dir", "agility_esq", "vel10",
  "wells", "prancha", "medball", "toque30", "media_tecnica", "media_tatica",
];

const W = 160;
const H = 74;
const PAD = { l: 8, r: 8, t: 14, b: 14 };

/**
 * Um gráfico pequeno por indicador, da 1ª à última avaliação. Nos testes de tempo (menor é melhor) o eixo
 * é invertido: em todos os gráficos, subir é melhorar. A linha tracejada dourada é a média do time.
 */
function LineChart({ k, history, teamMean }: { k: string; history: HistoryPoint[]; teamMean: number | null }) {
  const meta = indicatorMeta(k);
  const pts = history.map((h, i) => ({ i, v: h.indicators[k], label: h.label })).filter((p): p is { i: number; v: number; label: string } => typeof p.v === "number");
  const all = [...pts.map((p) => p.v), ...(teamMean != null ? [teamMean] : [])];
  let min = Math.min(...all);
  let max = Math.max(...all);
  if (max === min) { min -= 1; max += 1; }
  const span = max - min;
  min -= span * 0.15;
  max += span * 0.15;
  const n = history.length;
  const x = (i: number) => (n === 1 ? W / 2 : PAD.l + (i / (n - 1)) * (W - PAD.l - PAD.r));
  const y = (v: number) => {
    const t = (v - min) / (max - min); // 0 = mínimo
    const up = meta.higherIsBetter ? t : 1 - t; // subir = melhorar
    return H - PAD.b - up * (H - PAD.t - PAD.b);
  };
  const last = pts[pts.length - 1];

  return (
    <figure className="flex flex-col gap-1 rounded-xl border border-border bg-card p-2.5">
      <figcaption className="flex flex-col">
        <span className="text-xs leading-tight font-semibold">{meta.name}</span>
        <span className="text-sm font-bold">{fmt(k, last.v)}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img"
        aria-label={`${meta.name}: ${pts.map((p) => `${p.label} ${fmt(k, p.v)}`).join(", ")}`}>
        {teamMean != null && (
          <line x1={PAD.l} x2={W - PAD.r} y1={y(teamMean)} y2={y(teamMean)} className="stroke-gold" strokeWidth={1.2} strokeDasharray="3 3" />
        )}
        <polyline points={pts.map((p) => `${x(p.i)},${y(p.v)}`).join(" ")} fill="none" className="stroke-primary" strokeWidth={2} strokeLinejoin="round" />
        {pts.map((p, idx) => (
          <g key={p.i}>
            <circle cx={x(p.i)} cy={y(p.v)} r={3} className="fill-primary" />
            {(idx === 0 || idx === pts.length - 1) && (
              <text x={x(p.i)} y={y(p.v) - 5} textAnchor={idx === 0 && pts.length > 1 ? "start" : "end"} className="fill-foreground" fontSize={8.5} fontWeight={700}>
                {p.v.toFixed(meta.decimals).replace(".", ",")}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="flex justify-between text-[10px] text-muted-foreground">
        <span>{history[0].label}</span>
        {n > 1 && <span>{history[n - 1].label}</span>}
      </div>
    </figure>
  );
}

/** Gráficos de evolução: só os indicadores com 2 ou mais medidas. */
export function EvolutionCharts({ history, team }: { history: HistoryPoint[]; team?: Indicators[] }) {
  const keys = CHART_KEYS.filter((k) => history.filter((h) => typeof h.indicators[k] === "number").length >= 2);
  if (history.length < 2 || !keys.length) {
    return <p className="text-sm text-muted-foreground">Os gráficos de evolução aparecem a partir da 2ª avaliação.</p>;
  }
  const teamMean = (k: string) => {
    const v = (team ?? []).map((t) => t[k]).filter((x): x is number => typeof x === "number");
    return v.length >= 3 ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  const hasTeam = keys.some((k) => teamMean(k) != null);
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {keys.map((k) => <LineChart key={k} k={k} history={history} teamMean={teamMean(k)} />)}
      </div>
      <p className="text-xs text-muted-foreground">
        Em todos os gráficos, subir é melhorar (nos testes de tempo, menos segundos fica mais alto).
        {hasTeam && " A linha tracejada dourada é a média do time."}
      </p>
    </div>
  );
}

/** Radar dos 6 fundamentos (0 a 3): avaliação atual cheia, anterior tracejada por cima. */
export function SkillRadar({ now, previous }: { now: Indicators; previous?: Indicators | null }) {
  const keys = SKILLS.map((s) => `media_${s.key}`);
  if (!keys.some((k) => typeof now[k] === "number")) return null;
  const cx = 170, cy = 112, R = 72;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / keys.length;
  const pt = (i: number, v: number) => [cx + Math.cos(angle(i)) * (v / 3) * R, cy + Math.sin(angle(i)) * (v / 3) * R];
  const poly = (ind: Indicators) => keys.map((k, i) => pt(i, ind[k] ?? 0).join(",")).join(" ");
  const hasPrev = !!previous && keys.some((k) => typeof previous[k] === "number");

  return (
    <figure className="flex flex-col items-center gap-1">
      <svg viewBox="0 0 340 228" className="h-auto w-full max-w-96" role="img"
        aria-label={`Fundamentos: ${SKILLS.map((s) => `${s.name} ${fmt(`media_${s.key}`, now[`media_${s.key}`])}`).join(", ")}`}>
        {[1, 2, 3].map((r) => (
          <polygon key={r} points={keys.map((_, i) => pt(i, r).join(",")).join(" ")} fill="none" className="stroke-border" strokeWidth={1} />
        ))}
        {keys.map((_, i) => {
          const [x, y] = pt(i, 3);
          return <line key={i} x1={cx} y1={cy} x2={x} y2={y} className="stroke-border" strokeWidth={1} />;
        })}
        {hasPrev && <polygon points={poly(previous!)} className="fill-gold/15 stroke-gold" strokeWidth={1.5} strokeDasharray="4 3" />}
        <polygon points={poly(now)} className="fill-primary/25 stroke-primary" strokeWidth={2} />
        {SKILLS.map((s, i) => {
          const [x, y] = pt(i, 3.4);
          const v = now[`media_${s.key}`];
          return (
            <text key={s.key} x={x} y={y} textAnchor={Math.abs(x - cx) < 5 ? "middle" : x > cx ? "start" : "end"} dominantBaseline="middle" fontSize={10} className="fill-foreground">
              <tspan fontWeight={700}>{s.name}</tspan>
              <tspan dx={3} className="fill-muted-foreground">{v == null ? "-" : v.toFixed(1).replace(".", ",")}</tspan>
            </text>
          );
        })}
      </svg>
      <figcaption className="flex flex-wrap justify-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><span className="inline-block size-2.5 rounded-sm bg-primary" /> Agora</span>
        {hasPrev && <span className="flex items-center gap-1"><span className="inline-block size-2.5 rounded-sm border border-dashed border-gold" /> Anterior</span>}
        <span>Notas de 0 a 3</span>
      </figcaption>
    </figure>
  );
}

/** Barra de progresso de uma meta com número: quanto do caminho até o alvo o valor de agora já cobre. */
export function GoalProgress({ indicator, target, value }: { indicator: string; target: number | null; value: number | null | undefined }) {
  if (target == null || value == null || !indicator) return null;
  const meta = indicatorMeta(indicator);
  const ratio = meta.higherIsBetter ? value / target : target / value;
  const pct = Math.max(0, Math.min(100, Math.round(ratio * 100)));
  const done = meta.higherIsBetter ? value >= target : value <= target;
  return (
    <div className="mt-1 flex flex-col gap-0.5">
      <div className="h-2 overflow-hidden rounded-full bg-secondary">
        <div className={done ? "h-full bg-success" : "h-full bg-gold"} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-muted-foreground">
        Hoje {fmt(indicator, value)} · meta {fmt(indicator, target)}{done ? " · já chegou" : ""}
      </span>
    </div>
  );
}
