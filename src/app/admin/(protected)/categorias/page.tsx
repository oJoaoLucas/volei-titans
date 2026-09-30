import { Stack } from "@phosphor-icons/react/dist/ssr";
import { listCategories } from "@/lib/data/categories";
import { listAthletes } from "@/lib/data/athletes";
import { TurmaAthletesDialog } from "@/components/admin/TurmaAthletesDialog";
import { CategoryDialog } from "@/components/admin/CategoryDialog";
import { EmptyState } from "@/components/brand/EmptyState";
import { ActiveToggle } from "@/components/admin/ActiveToggle";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { WEEKDAY_NAMES } from "@/lib/utils/format";
import type { Category } from "@/lib/types";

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

  const active = categories.filter((c) => c.active);
  const inactive = categories.filter((c) => !c.active);

  const renderRows = (list: Category[]) => {
    return (
      <ul className="divide-y divide-border">
        {list.map((category) => {
          const members = byTurma.get(category.id) ?? [];
          return (
            <li key={category.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3.5 first:pt-0 last:pb-0">
              <div className={category.active ? "min-w-0" : "min-w-0 opacity-70"}>
                <p className="text-lg leading-tight font-bold">{category.name}</p>
                <p className="mt-0.5 text-muted-foreground">
                  {category.training_days.length > 0
                    ? category.training_days
                        .slice()
                        .sort()
                        .map((d) => WEEKDAY_NAMES[d].slice(0, 3))
                        .join(", ")
                    : "Sem dias definidos"}
                  {category.training_time ? `, ${category.training_time.slice(0, 5)}` : ""}
                  {" · "}
                  {members.length} {members.length === 1 ? "integrante" : "integrantes"}
                </p>
                <TurmaAthletesDialog turmaName={category.name} athletes={members} />
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-muted-foreground">{category.active ? "Ativa" : "Desativada"}</span>
                <ActiveToggle categoryId={category.id} active={category.active} />
                <CategoryDialog category={category} />
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Turmas"
        description={`${active.length} ${active.length === 1 ? "ativa" : "ativas"}${inactive.length > 0 ? ` e ${inactive.length} ${inactive.length === 1 ? "desativada" : "desativadas"}` : ""}. Turma desativada some da chamada e do formulário de inscrição, mas os atletas continuam cadastrados.`}
        actions={<CategoryDialog />}
      />

      {categories.length === 0 ? (
        <EmptyState
          icon={Stack}
          title="Nenhuma turma ainda"
          description='Toque em "Nova categoria" para criar a primeira turma (ex: 30+ Feminino Sexta).'
        />
      ) : (
        <>
          <Panel title="Ativas">
            {active.length > 0 ? renderRows(active) : <p className="text-muted-foreground">Nenhuma turma ativa.</p>}
          </Panel>
          {inactive.length > 0 && (
            <Panel title="Desativadas">
              renderRows(inactive)
            </Panel>
          )}
        </>
      )}
    </div>
  );
}
