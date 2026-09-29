import { Stack, Users } from "@phosphor-icons/react/dist/ssr";
import { listCategories } from "@/lib/data/categories";
import { countActiveAthletesByCategory } from "@/lib/data/athletes";
import { CategoryDialog } from "@/components/admin/CategoryDialog";
import { EmptyState } from "@/components/brand/EmptyState";
import { ActiveToggle } from "@/components/admin/ActiveToggle";
import { WEEKDAY_NAMES } from "@/lib/utils/format";

export default async function CategoriasPage() {
  const [categories, counts] = await Promise.all([listCategories(), countActiveAthletesByCategory()]);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-5xl md:text-6xl">Turmas</h1>
      <CategoryDialog />

      {categories.length === 0 ? (
        <EmptyState
          icon={Stack}
          title="Nenhuma categoria ainda"
          description='Toque em "Nova categoria" para criar a primeira turma (ex: 30+ Feminino Sexta).'
        />
      ) : (
        <ul className="divide-y divide-border">
          {categories.map((category) => (
            <li key={category.id} className="flex items-center justify-between gap-3 py-4">
              <div className={category.active ? "" : "opacity-60"}>
                <p className="text-lg font-bold">
                  {category.name}
                  {!category.active && <span className="ml-2 text-sm font-semibold text-muted-foreground">(desativada)</span>}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 font-semibold">
                  <Users className="size-4 text-primary" weight="fill" />
                  {counts[category.id] ?? 0} {(counts[category.id] ?? 0) === 1 ? "atleta" : "atletas"}
                </p>
                <p className="text-muted-foreground">
                  {category.training_days.length > 0
                    ? category.training_days
                        .slice()
                        .sort()
                        .map((d) => WEEKDAY_NAMES[d].slice(0, 3))
                        .join(", ")
                    : "Sem dias definidos"}
                  {category.training_time ? `, ${category.training_time.slice(0, 5)}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <ActiveToggle categoryId={category.id} active={category.active} />
                <CategoryDialog category={category} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
