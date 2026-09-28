import { Layers } from "lucide-react";
import { listCategories } from "@/lib/data/categories";
import { CategoryDialog } from "@/components/admin/CategoryDialog";
import { EmptyState } from "@/components/brand/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { ActiveToggle } from "@/components/admin/ActiveToggle";
import { WEEKDAY_NAMES } from "@/lib/utils/format";

export default async function CategoriasPage() {
  const categories = await listCategories();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl">Categorias</h1>
      <CategoryDialog />

      {categories.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="Nenhuma categoria ainda"
          description='Toque em "Nova categoria" para criar a primeira turma (ex: Feminino, Masculino, Master 30+).'
        />
      ) : (
        <div className="flex flex-col gap-3">
          {categories.map((category) => (
            <Card key={category.id}>
              <CardContent className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-lg font-bold">{category.name}</p>
                  <p className="text-muted-foreground">
                    {category.training_days.length > 0
                      ? category.training_days
                          .slice()
                          .sort()
                          .map((d) => WEEKDAY_NAMES[d].slice(0, 3))
                          .join(", ")
                      : "Sem dias definidos"}
                    {category.training_time ? ` · ${category.training_time.slice(0, 5)}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <ActiveToggle categoryId={category.id} active={category.active} />
                  <CategoryDialog category={category} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
