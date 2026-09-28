import Link from "next/link";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";
import { AthleteForm } from "@/components/inscricao/AthleteForm";
import { listCategories } from "@/lib/data/categories";
import { getSettings } from "@/lib/data/settings";
import { adminCreateAthleteAction } from "./actions";

export default async function NovoAtletaPage() {
  const [categories, settings] = await Promise.all([listCategories({ onlyActive: true }), getSettings()]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link href="/admin/atletas" className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Atletas
      </Link>
      <h1 className="text-5xl">Novo atleta</h1>
      <AthleteForm
        mode="admin"
        categories={categories}
        action={adminCreateAthleteAction}
        submitLabel="Cadastrar atleta"
        defaultFee={{ amount: Number(settings.fee_amount), dueDay: settings.due_day }}
      />
    </div>
  );
}
