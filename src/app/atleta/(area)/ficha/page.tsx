import { FichaForm } from "@/components/atleta/FichaForm";
import { requireAthleteSession } from "@/lib/auth/athlete-session";
import { calculateAge } from "@/lib/utils/format";

export const metadata = { title: "Minha ficha" };

export default async function FichaPage() {
  const { athlete } = await requireAthleteSession();
  const cep = athlete.address_cep ?? "";
  return (
    <main className="flex flex-col gap-3">
      <div className="pb-1">
        <h1 className="text-2xl">Minha ficha</h1>
        <p className="text-sm text-muted-foreground">Uns 5 minutos. Vale por 12 meses; depois o sistema pede para renovar.</p>
      </div>
      <section className="rounded-2xl border border-border bg-card px-4 py-4">
        <FichaForm
          minor={calculateAge(athlete.birth_date) < 18}
          defaults={{
            rg: athlete.rg ?? "",
            cep: cep.length === 8 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep,
            street: athlete.address_street ?? "",
            number: athlete.address_number ?? "",
            complement: athlete.address_complement ?? "",
            district: athlete.address_district ?? "",
            city: athlete.address_city ?? "",
            state: athlete.address_state ?? "",
          }}
        />
      </section>
    </main>
  );
}
