import Link from "next/link";
import { Inbox } from "lucide-react";
import { listAthletes } from "@/lib/data/athletes";
import { getAthletePhotoUrl } from "@/lib/storage/photos";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { AthleteActions } from "@/components/admin/AthleteActions";
import { EmptyState } from "@/components/brand/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate, maskCpf, categoryNames } from "@/lib/utils/format";

export default async function InscricoesPage() {
  const pendentes = await listAthletes({ status: "pendente" });
  const photoUrls = await Promise.all(pendentes.map((a) => getAthletePhotoUrl(a.photo_path)));

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl">Inscrições pendentes</h1>

      {pendentes.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="Nenhuma inscrição pendente"
          description="Quando alguém se inscrever pelo link, o cadastro aparece aqui para aprovação."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {pendentes.map((athlete, i) => (
            <Card key={athlete.id}>
              <CardContent className="flex flex-col gap-4">
                <Link href={`/admin/atletas/${athlete.id}`} className="flex items-center gap-3">
                  <AthleteAvatar name={athlete.full_name} photoUrl={photoUrls[i]} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-bold">{athlete.full_name}</p>
                    <p className="truncate text-muted-foreground">
                      {categoryNames(athlete.categories)} · {maskCpf(athlete.cpf)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Inscrito em {formatDate(athlete.created_at)}
                    </p>
                  </div>
                </Link>
                <AthleteActions athlete={athlete} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
