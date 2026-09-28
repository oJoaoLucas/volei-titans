import { notFound } from "next/navigation";
import { AthleteForm } from "@/components/inscricao/AthleteForm";
import { getAthlete } from "@/lib/data/athletes";
import { getAthletePhotoUrl } from "@/lib/storage/photos";
import { listCategories } from "@/lib/data/categories";
import { updateAthleteAction } from "./actions";

export default async function EditarAtletaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [athlete, categories] = await Promise.all([getAthlete(id), listCategories()]);
  if (!athlete) notFound();

  const photoUrl = await getAthletePhotoUrl(athlete.photo_path);
  const action = updateAthleteAction.bind(null, id);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl">Editar atleta</h1>
      <AthleteForm
        mode="admin"
        categories={categories}
        action={action}
        submitLabel="Salvar alterações"
        athlete={athlete}
        photoUrl={photoUrl}
      />
    </div>
  );
}
