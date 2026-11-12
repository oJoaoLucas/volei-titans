import Link from "next/link";
import { notFound } from "next/navigation";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";
import { AthleteForm } from "@/components/inscricao/AthleteForm";
import { getAthlete } from "@/lib/data/athletes";
import { getAthletePhotoUrl } from "@/lib/storage/photos";
import { listCategories } from "@/lib/data/categories";
import { getSettings } from "@/lib/data/settings";
import { getSession } from "@/lib/auth/session";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { EditLockGate } from "@/components/admin/EditLock";
import { seesMoney } from "@/lib/auth/roles";
import { updateAthleteAction } from "./actions";

export default async function EditarAtletaPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  // a comissão não vê a mensalidade: nem o campo nem o valor vão para a página
  const money = !!session && seesMoney(session.role);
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
      <h1 className="text-3xl">Editar atleta</h1>
      <EditLockGate lockKey={`atleta:${id}`} who={session ? ROLE_LABEL[session.role] : "Alguém"}>
      <AthleteForm
        mode="admin"
        categories={categories}
        action={action}
        submitLabel="Salvar alterações"
        athlete={money ? athlete : { ...athlete, fee_amount: null, fee_due_day: null }}
        photoUrl={photoUrl}
        defaultFee={{ amount: Number(settings.fee_amount), dueDay: settings.due_day }}
        showFee={money}
      />
      </EditLockGate>
    </div>
  );
}
