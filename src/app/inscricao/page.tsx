import { Logo } from "@/components/brand/Logo";
import { AthleteForm } from "@/components/inscricao/AthleteForm";
import { listCategories } from "@/lib/data/categories";
import { publicSignupAction } from "./actions";

export const metadata = { title: "Inscrição — Titans Araras" };

// as turmas mudam no banco, então a página não pode ser fixada no build
export const dynamic = "force-dynamic";

export default async function InscricaoPage() {
  const categories = await listCategories({ onlyActive: true });

  return (
    <div className="dark min-h-dvh bg-background text-foreground">
      <div className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo size={96} />
          <h1 className="text-2xl">Ficha de inscrição</h1>
          <p className="text-muted-foreground">
            Preencha seus dados para entrar no Titans Araras. A comissão confirma seu cadastro em
            seguida.
          </p>
        </div>

        <AthleteForm
          mode="public"
          categories={categories}
          action={publicSignupAction}
          submitLabel="Enviar inscrição"
        />
      </div>
    </div>
  );
}
