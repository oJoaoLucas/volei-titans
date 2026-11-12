import Link from "next/link";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";
import { AthleteForm } from "@/components/inscricao/AthleteForm";
import { listCategories } from "@/lib/data/categories";
import { getSettings } from "@/lib/data/settings";
import { getSession } from "@/lib/auth/session";
import { seesMoney } from "@/lib/auth/roles";
import { getTrialRequest } from "@/lib/data/trials";
import { adminCreateAthleteAction } from "./actions";

export default async function NovoAtletaPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await getSession();
  const params = await searchParams;
  const [categories, settings] = await Promise.all([listCategories({ onlyActive: true }), getSettings()]);

  // vindo de uma aula experimental: já traz nome, telefone e turmas que a pessoa pediu
  const trialId = typeof params.experimental === "string" ? params.experimental : null;
  const trial = trialId ? await getTrialRequest(trialId).catch(() => null) : null;
  const activeIds = new Set(categories.map((c) => c.id));
  const prefill = trial
    ? { full_name: trial.full_name, phone: trial.phone, category_ids: trial.category_ids.filter((id) => activeIds.has(id)) }
    : undefined;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link href="/admin/atletas" className="flex w-fit items-center gap-1 text-sm font-semibold text-primary">
        <CaretLeft className="size-4" weight="bold" /> Atletas
      </Link>
      <h1 className="text-3xl">Novo atleta</h1>
      <AthleteForm
        mode="admin"
        categories={categories}
        action={adminCreateAthleteAction}
        submitLabel="Cadastrar atleta"
        defaultFee={{ amount: Number(settings.fee_amount), dueDay: settings.due_day }}
        showFee={!!session && seesMoney(session.role)}
        prefill={prefill}
      />
    </div>
  );
}
