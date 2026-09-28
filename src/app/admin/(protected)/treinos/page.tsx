import Link from "next/link";
import { CalendarCheck, ChartColumnBig, Ban } from "lucide-react";
import { listTrainings } from "@/lib/data/trainings";
import { listCategories } from "@/lib/data/categories";
import { NewTrainingDialog } from "@/components/admin/NewTrainingDialog";
import { EmptyState } from "@/components/brand/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils/format";

export default async function TreinosPage() {
  const [trainings, categories] = await Promise.all([
    listTrainings({ includeCanceled: true }),
    listCategories(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl">Treinos</h1>
      <NewTrainingDialog categories={categories} />

      <Button variant="outline" asChild>
        <Link href="/admin/treinos/presenca">
          <ChartColumnBig className="size-5" /> Presença do mês
        </Link>
      </Button>

      {trainings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="Nenhum treino ainda"
          description='Toque em "Novo treino" para abrir a primeira chamada.'
        />
      ) : (
        <div className="flex flex-col gap-2">
          {trainings.map((training) => (
            <Link key={training.id} href={`/admin/treinos/${training.id}`}>
              <Card>
                <CardContent className="flex items-center justify-between">
                  <div>
                    <p className="text-lg font-bold">{formatDate(training.date)}</p>
                    <p className="text-muted-foreground">
                      {training.categories?.name ?? "Todas as categorias"}
                    </p>
                  </div>
                  {training.canceled && (
                    <span className="flex items-center gap-1 text-sm font-bold text-destructive">
                      <Ban className="size-4" /> Cancelado
                    </span>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
