import { AthleteForm } from "@/components/inscricao/AthleteForm";
import { listCategories } from "@/lib/data/categories";
import { adminCreateAthleteAction } from "./actions";

export default async function NovoAtletaPage() {
  const categories = await listCategories({ onlyActive: true });

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl">Novo atleta</h1>
      <AthleteForm
        mode="admin"
        categories={categories}
        action={adminCreateAthleteAction}
        submitLabel="Cadastrar atleta"
      />
    </div>
  );
}
