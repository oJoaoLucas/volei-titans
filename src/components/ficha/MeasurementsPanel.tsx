import Link from "next/link";
import { PencilSimple, Plus } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { Panel } from "@/components/admin/Panel";
import { Button } from "@/components/ui/button";
import { LineChart } from "@/components/ficha/LineChart";
import { DeleteMeasurementButton } from "@/components/ficha/DeleteMeasurementButton";
import {
  CHART_KEYS,
  FAT_METHOD_LABELS,
  SUMMARY_FIELDS,
  formatMeasure,
  formatMeasureDelta,
  summarizeAll,
  type Measurement,
  type SummaryKey,
} from "@/lib/ficha/medidas";
import { formatDate } from "@/lib/utils/format";

const FIELD = Object.fromEntries(SUMMARY_FIELDS.map((f) => [f.key, f])) as Record<SummaryKey, (typeof SUMMARY_FIELDS)[number]>;

/**
 * Medidas físicas na aba Ficha técnica: a última medição com a diferença para a anterior, a evolução
 * do que muda (peso, gordura, cintura, impulsão) e o histórico. A diferença fica sem cor de "bom" ou
 * "ruim": peso subir ou descer depende de cada um, quem interpreta é a comissão.
 */
export function MeasurementsPanel({
  athleteId,
  measurements,
  chartKey,
  chartHref,
}: {
  athleteId: string;
  /** da mais nova para a mais antiga */
  measurements: Measurement[];
  chartKey: string | undefined;
  /** endereço desta página com ?medida=<chave> */
  chartHref: (key: SummaryKey) => string;
}) {
  const newHref = `/admin/atletas/${athleteId}/ficha/medidas/nova`;
  const action = (
    <Button size="sm" variant="outline" asChild>
      <Link href={newHref}>
        <Plus className="size-4" weight="bold" /> Registrar medidas
      </Link>
    </Button>
  );

  if (measurements.length === 0) {
    return (
      <Panel title="Medidas físicas" action={action}>
        <p className="max-w-prose text-muted-foreground">
          Peso, altura, % de gordura, cintura e os alcances de ataque e bloqueio. IMC, massa magra e impulsão saem
          na conta.
        </p>
      </Panel>
    );
  }

  const summaries = summarizeAll(measurements);
  const [latest] = measurements;
  const now = summaries[0];
  const before = summaries[1] ?? null;
  const shown = SUMMARY_FIELDS.filter((f) => now[f.key] !== null);

  // gráfico: só o que tem pelo menos dois valores no histórico
  const chartable = CHART_KEYS.filter((k) => summaries.filter((s) => s[k] !== null).length >= 2);
  const active = chartable.find((k) => k === chartKey) ?? chartable[0];
  const points = active
    ? [...measurements]
        .map((m, i) => ({ label: formatDate(m.measured_on).slice(0, 5), value: summaries[i][active] }))
        .reverse()
    : [];

  return (
    <Panel title="Medidas físicas" action={action}>
      <p className="-mt-1 text-muted-foreground">
        {formatDate(latest.measured_on)}
        {latest.body_fat_method && latest.body_fat_pct !== null && <> · gordura por {FAT_METHOD_LABELS[latest.body_fat_method].toLowerCase()}</>}
        {before && <> · diferença para {formatDate(measurements[1].measured_on)}</>}
      </p>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
        {shown.map((f) => {
          const diff = before ? formatMeasureDelta(now[f.key], before[f.key], f.decimals, f.unit) : null;
          return (
            <div key={f.key} className="rounded-2xl bg-secondary px-3 py-2.5">
              <dt className="text-sm font-semibold text-muted-foreground">{f.label}</dt>
              <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                <span className="font-heading text-3xl leading-none tabular-nums">{formatMeasure(now[f.key], f.decimals)}</span>
                {f.unit && <span className="text-sm font-semibold text-muted-foreground">{f.unit}</span>}
                {diff && <span className="text-sm font-bold text-muted-foreground tabular-nums">{diff}</span>}
              </dd>
            </div>
          );
        })}
      </dl>

      {latest.notes && <p className="mt-3 max-w-prose whitespace-pre-line text-pretty text-muted-foreground">{latest.notes}</p>}

      {active && (
        <div className="mt-5">
          <nav aria-label="Escolher a medida do gráfico" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {chartable.map((k) => (
              <Link
                key={k}
                href={chartHref(k)}
                scroll={false}
                aria-current={k === active ? "true" : undefined}
                className={cn(
                  "flex h-10 shrink-0 items-center rounded-pill border px-4 text-sm font-bold transition-colors duration-150",
                  k === active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {FIELD[k].label}
              </Link>
            ))}
          </nav>
          {/* o botão ativo pode estar fora da tela na faixa que rola: o nome fica escrito aqui */}
          <p className="mt-2 font-semibold">
            {FIELD[active].label} <span className="font-normal text-muted-foreground">({FIELD[active].unit})</span>
          </p>
          <LineChart points={points} label={`${FIELD[active].label} (${FIELD[active].unit})`} decimals={FIELD[active].decimals} />
        </div>
      )}

      <h3 className="mt-5 text-2xl">Medições</h3>
      <ul className="divide-y divide-border">
        {measurements.map((m, i) => {
          const s = summaries[i];
          const dateLabel = formatDate(m.measured_on);
          const line = [
            s.weight_kg !== null && formatMeasure(s.weight_kg, 1, "kg"),
            s.body_fat_pct !== null && `${formatMeasure(s.body_fat_pct, 1, "%")} gordura`,
            s.attack_jump_cm !== null && `impulsão ${formatMeasure(s.attack_jump_cm, 0, "cm")}`,
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <li key={m.id} className="flex items-center gap-3 py-3">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{dateLabel}</span>
                <span className="block truncate text-sm text-muted-foreground">{line || "só alcances e medidas"}</span>
              </span>
              <Button variant="outline" size="sm" className="max-sm:size-10 max-sm:px-0" asChild>
                <Link href={`/admin/atletas/${athleteId}/ficha/medidas/${m.id}/editar`} aria-label={`Editar medidas de ${dateLabel}`}>
                  <PencilSimple className="size-4" /> <span className="hidden sm:inline">Editar</span>
                </Link>
              </Button>
              <DeleteMeasurementButton athleteId={athleteId} measurementId={m.id} dateLabel={dateLabel} />
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
