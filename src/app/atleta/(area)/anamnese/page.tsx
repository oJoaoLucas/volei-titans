import { AnamneseForm } from "@/components/atleta/AnamneseForm";
import { requireAthleteSession } from "@/lib/auth/athlete-session";
import { getDraft, listSubmitted } from "@/lib/data/anamnese";
import { formatDate } from "@/lib/utils/format";

export const metadata = { title: "Anamnese" };

/**
 * 1ª vez: anamnese completa. Depois: resumida (só o que muda com o tempo), já preenchida com a anterior;
 * o atleta só confirma ou altera. Um rascunho começado continua de onde parou.
 */
export default async function AnamnesePage() {
  const { athlete } = await requireAthleteSession();
  const [draft, submitted] = await Promise.all([getDraft(athlete.id), listSubmitted(athlete.id)]);
  const previous = submitted[0] ?? null;
  const kind = previous ? "resumida" : "completa";
  const initial = { ...(previous?.answers ?? {}), ...(draft?.answers ?? {}) };

  return (
    <main className="flex flex-col gap-3">
      <div className="pb-1">
        <h1 className="text-2xl">{previous ? "Atualizar anamnese" : "Anamnese"}</h1>
        <p className="text-sm text-muted-foreground">
          {previous
            ? `Já vem com o que você respondeu em ${formatDate(previous.submitted_at!.slice(0, 10))}. Confira e mude o que mudou.`
            : "Uns 15 minutos. Ajuda a comissão a treinar você com mais segurança. Não tem resposta certa."}
        </p>
      </div>
      <section className="rounded-2xl border border-border bg-card px-4 py-4">
        <AnamneseForm kind={kind} initial={initial} />
      </section>
    </main>
  );
}
