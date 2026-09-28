import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";
import { AthleteForm } from "@/components/inscricao/AthleteForm";
import { getAthlete } from "@/lib/data/athletes";
import { getAthletePhotoUrl } from "@/lib/storage/photos";
import { listCategories } from "@/lib/data/categories";
import { getSettings } from "@/lib/data/settings";
import { updateAthleteAction } from "./actions";

export default async function EditarAtletaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [athlete, allCategories, settings] = await Promise.all([getAthlete(id), listCategories(), getSettings()]);
  if (!athlete) notFound();

  // turmas desativadas só aparecem se o atleta ainda estiver nelas
  const mine = new Set(athlete.categories.map((c) => c.id));
  const categories = allCategories.filter((c) => c.active || mine.has(c.id));

  const photoUrl = await getAthletePhotoUrl(athlete.photo_path);
  const action = updateAthleteAction.bind(null, id);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link href={`/admin/atletas/${id}`} className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Voltar pro perfil
      </Link>
      <h1 className="text-5xl">Editar atleta</h1>
      <AthleteForm
        mode="admin"
        categories={categories}
        action={action}
        submitLabel="Salvar alterações"
        athlete={athlete}
        photoUrl={photoUrl}
        defaultFee={{ amount: Number(settings.fee_amount), dueDay: settings.due_day }}
      />
    </div>
  );
}
