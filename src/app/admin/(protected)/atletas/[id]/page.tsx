import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, FileDown } from "lucide-react";
import { getAthlete } from "@/lib/data/athletes";
import { getAthletePhotoUrl } from "@/lib/storage/photos";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { AthleteStatusBadge } from "@/components/brand/StatusBadge";
import { AthleteActions } from "@/components/admin/AthleteActions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate, maskCpf, categoryNames } from "@/lib/utils/format";

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-lg">{value || "—"}</p>
    </div>
  );
}

export default async function AtletaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const athlete = await getAthlete(id);
  if (!athlete) notFound();

  const photoUrl = await getAthletePhotoUrl(athlete.photo_path);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <AthleteAvatar name={athlete.full_name} photoUrl={photoUrl} className="size-16" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl">{athlete.full_name}</h1>
          <AthleteStatusBadge status={athlete.status} />
        </div>
        <Button variant="outline" size="icon-sm" asChild aria-label="Editar">
          <Link href={`/admin/atletas/${athlete.id}/editar`}>
            <Pencil className="size-4" />
          </Link>
        </Button>
      </div>

      <AthleteActions athlete={athlete} />

      <Button variant="outline" asChild>
        <a href={`/admin/exportar/ficha/${athlete.id}`}>
          <FileDown className="size-4" /> Baixar ficha em PDF
        </a>
      </Button>

      {athlete.status === "recusado" && athlete.rejection_reason && (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">Motivo da recusa</p>
            <p>{athlete.rejection_reason}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="grid grid-cols-2 gap-4">
          <Field label="Turmas" value={categoryNames(athlete.categories)} />
          <Field label="Data de nascimento" value={formatDate(athlete.birth_date)} />
          <Field label="Telefone" value={athlete.phone} />
          <Field label="E-mail" value={athlete.email} />
          <Field label="CPF" value={maskCpf(athlete.cpf)} />
          <Field label="Profissão" value={athlete.profession} />
          <Field label="Uniforme" value={athlete.uniform_size} />
          <Field label="Cadastrado em" value={formatDate(athlete.created_at)} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-4">
          <p className="font-heading text-sm uppercase text-muted-foreground">Urgência</p>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Nome" value={athlete.emergency_name} />
            <Field label="Telefone" value={athlete.emergency_phone} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-4">
          <p className="font-heading text-sm uppercase text-muted-foreground">Saúde</p>
          <Field
            label="Medicamento contínuo"
            value={athlete.continuous_med ? athlete.continuous_med_desc || "Sim" : "Não"}
          />
          <Field
            label="Alergia a remédio"
            value={athlete.drug_allergy ? athlete.drug_allergy_desc || "Sim" : "Não"}
          />
          <Field label="Doença" value={athlete.disease ? athlete.disease_desc || "Sim" : "Não"} />
        </CardContent>
      </Card>
    </div>
  );
}
