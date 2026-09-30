import Link from "next/link";
import { CheckCircle, Tray, Warning, WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { listAthletes } from "@/lib/data/athletes";
import { getAthletePhotoUrls } from "@/lib/storage/photos";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { AthleteActions } from "@/components/admin/AthleteActions";
import { EmptyState } from "@/components/brand/EmptyState";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/admin/PageHeader";
import { whatsappChamarInscricao } from "@/lib/utils/whatsapp";
import { calculateAge, formatDate } from "@/lib/utils/format";
import type { Athlete } from "@/lib/types";

/** Resumo de saúde em uma linha: o que a comissão precisa saber antes de aprovar. */
function healthFlags(a: Athlete): string[] {
  const flags: string[] = [];
  if (a.continuous_med) flags.push("remédio contínuo");
  if (a.drug_allergy) flags.push("alergia a remédio");
  if (a.disease) flags.push("doença");
  return flags;
}

export default async function InscricoesPage() {
  // quem espera há mais tempo aparece primeiro
  const pendentes = (await listAthletes({ status: "pendente" })).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const photoUrls = await getAthletePhotoUrls(pendentes.map((a) => a.photo_path));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Inscrições"
        description={
          pendentes.length > 0
            ? `${pendentes.length} ${pendentes.length === 1 ? "pessoa aguardando" : "pessoas aguardando"} aprovação, a mais antiga primeiro.`
            : "Cadastros feitos pelo link público esperando a decisão da comissão."
        }
      />

      {pendentes.length === 0 ? (
        <EmptyState
          icon={Tray}
          title="Nenhuma inscrição pendente"
          description="Quando alguém se inscrever pelo link, o cadastro aparece aqui para aprovação."
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {pendentes.map((athlete, i) => {
            const flags = healthFlags(athlete);
            return (
              <li
                key={athlete.id}
                className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-card p-4"
              >
                <Link href={`/admin/atletas/${athlete.id}`} className="flex items-center gap-3">
                  <AthleteAvatar name={athlete.full_name} photoUrl={photoUrls[i]} className="size-14" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xl leading-tight font-bold">{athlete.full_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {calculateAge(athlete.birth_date)} anos, inscrito em {formatDate(athlete.created_at)}
                    </p>
                  </div>
                </Link>

                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {athlete.categories.length === 0 ? (
                      <span className="text-sm text-muted-foreground">Sem turma escolhida</span>
                    ) : (
                      athlete.categories.map((c) => (
                        <span key={c.id} className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                          {c.name}
                        </span>
                      ))
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <p className="whitespace-nowrap">{athlete.phone}</p>
                    <Button variant="whatsapp" size="sm" asChild>
                      <a
                        href={whatsappChamarInscricao(athlete.phone, athlete.full_name.split(" ")[0])}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Chamar ${athlete.full_name.split(" ")[0]} no WhatsApp`}
                      >
                        <WhatsappLogo className="size-4" weight="fill" /> Chamar
                      </a>
                    </Button>
                  </div>
                  {flags.length > 0 ? (
                    <p className="flex items-start gap-2 text-sm font-semibold text-gold-text">
                      <Warning className="mt-0.5 size-4 shrink-0" weight="fill" />
                      Saúde: {flags.join(", ")}
                    </p>
                  ) : (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle className="size-4 shrink-0 text-success" weight="fill" />
                      Sem restrições de saúde
                    </p>
                  )}
                </div>

                <AthleteActions athlete={athlete} whatsapp={false} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
