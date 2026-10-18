import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";
import { getAthlete } from "@/lib/data/athletes";
import { listMeasurements } from "@/lib/data/ficha";
import { INPUT_FIELDS, formatMeasure, type InputKey, type Measurement } from "@/lib/ficha/medidas";
import { MeasurementForm } from "@/components/ficha/MeasurementForm";
import { todayInSaoPaulo } from "@/lib/utils/format";

/** Último valor conhecido de um campo (a medição mais recente que trouxe ele). */
function lastKnown(measurements: Measurement[], key: InputKey): number | null {
  return measurements.find((m) => m[key] !== null)?.[key] ?? null;
}

export default async function NovaMedidaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [athlete, measurements] = await Promise.all([getAthlete(id), listMeasurements(id)]);
  if (!athlete) notFound();

  const carry = { height_cm: lastKnown(measurements, "height_cm"), standing_reach_cm: lastKnown(measurements, "standing_reach_cm") };
  const last = measurements.length
    ? (Object.fromEntries(INPUT_FIELDS.map((f) => [f.key, lastKnown(measurements, f.key)])) as Record<InputKey, number | null>)
    : null;
  // altura e alcance em pé quase não mudam em adulto: já vêm preenchidos
  const values = Object.fromEntries(INPUT_FIELDS.map((f) => [f.key, ""])) as Record<InputKey, string>;
  if (carry.height_cm !== null) values.height_cm = formatMeasure(carry.height_cm, 0);
  if (carry.standing_reach_cm !== null) values.standing_reach_cm = formatMeasure(carry.standing_reach_cm, 0);
  const today = todayInSaoPaulo();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <Link href={`/admin/atletas/${id}/ficha`} className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Voltar pra ficha
      </Link>
      <div>
        <h1 className="text-4xl md:text-5xl">Medidas físicas</h1>
        <p className="text-muted-foreground">{athlete.full_name}</p>
      </div>
      <MeasurementForm
        athleteId={id}
        measurementId={null}
        today={today}
        carry={carry}
        last={last}
        initial={{ measured_on: today, body_fat_method: measurements[0]?.body_fat_method ?? null, notes: "", values }}
      />
    </div>
  );
}
