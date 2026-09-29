import { Stack } from "@phosphor-icons/react/dist/ssr";
import { listCategories } from "@/lib/data/categories";
import { listAthletes } from "@/lib/data/athletes";
import { TurmaAthletesDialog } from "@/components/admin/TurmaAthletesDialog";
import { CategoryDialog } from "@/components/admin/CategoryDialog";
import { EmptyState } from "@/components/brand/EmptyState";
import { ActiveToggle } from "@/components/admin/ActiveToggle";
import { WEEKDAY_NAMES } from "@/lib/utils/format";

export default async function CategoriasPage() {
  const [categories, activeAthletes] = await Promise.all([listCategories(), listAthletes({ status: "ativo" })]);

  // atletas ativos de cada turma (já vêm em ordem alfabética)
  const byTurma = new Map<string, { id: string; full_name: string; phone: string }[]>();
  for (const athlete of activeAthletes) {
    for (const turma of athlete.categories) {
      const list = byTurma.get(turma.id) ?? [];
      list.push({ id: athlete.id, full_name: athlete.full_name, phone: athlete.phone });
      byTurma.set(turma.id, list);
    }
  }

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
                <TurmaAthletesDialog turmaName={category.name} athletes={byTurma.get(category.id) ?? []} />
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
