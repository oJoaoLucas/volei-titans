import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";
import { getAthlete } from "@/lib/data/athletes";
import { listMeasurements } from "@/lib/data/ficha";
import { INPUT_FIELDS, type InputKey } from "@/lib/ficha/medidas";
import { MeasurementForm } from "@/components/ficha/MeasurementForm";
import { formatDate, todayInSaoPaulo } from "@/lib/utils/format";

export default async function EditarMedidaPage({ params }: { params: Promise<{ id: string; medidaId: string }> }) {
  const { id, medidaId } = await params;
  const [athlete, measurements] = await Promise.all([getAthlete(id), listMeasurements(id)]);
  const index = measurements.findIndex((m) => m.id === medidaId);
  if (!athlete || index === -1) notFound();

  const m = measurements[index];
  const older = measurements.slice(index + 1);
  const known = (key: InputKey) => older.find((o) => o[key] !== null)?.[key] ?? null;
  // o campo mostra o número como a pessoa digita (vírgula, sem zeros sobrando)
  const values = Object.fromEntries(
    INPUT_FIELDS.map((f) => [f.key, m[f.key] === null ? "" : String(m[f.key]).replace(".", ",")])
  ) as Record<InputKey, string>;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <Link href={`/admin/atletas/${id}/ficha`} className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Voltar pra ficha
      </Link>
      <div>
        <h1 className="text-4xl md:text-5xl">Editar medidas</h1>
        <p className="text-muted-foreground">
          {athlete.full_name}, {formatDate(m.measured_on)}
        </p>
      </div>
      <MeasurementForm
        athleteId={id}
        measurementId={m.id}
        today={todayInSaoPaulo()}
        carry={{ height_cm: known("height_cm"), standing_reach_cm: known("standing_reach_cm") }}
        last={older.length ? (Object.fromEntries(INPUT_FIELDS.map((f) => [f.key, known(f.key)])) as Record<InputKey, number | null>) : null}
        initial={{ measured_on: m.measured_on, body_fat_method: m.body_fat_method, notes: m.notes ?? "", values }}
      />
    </div>
  );
}
