import { MyDataForm } from "@/components/atleta/MyDataForm";
import { requireAthleteSession } from "@/lib/auth/athlete-session";

export const metadata = { title: "Meus dados" };

export default async function MeusDadosPage() {
  const { athlete } = await requireAthleteSession();
  return (
    <main className="flex flex-col gap-3">
      <div className="pb-1">
        <h1 className="text-2xl">Meus dados</h1>
        <p className="text-sm text-muted-foreground">Mudou de número ou de contato de urgência? Corrija aqui.</p>
      </div>
      <section className="rounded-2xl border border-border bg-card px-4 py-4">
        <MyDataForm
          defaults={{
            phone: athlete.phone,
            email: athlete.email ?? "",
            emergency_name: athlete.emergency_name,
            emergency_relationship: athlete.emergency_relationship ?? "",
            emergency_phone: athlete.emergency_phone,
          }}
        />
      </section>
    </main>
  );
}
