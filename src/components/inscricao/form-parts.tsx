import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { Category } from "@/lib/types";

export function FormSection({
  id,
  title,
  hint,
  children,
}: {
  id?: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="flex scroll-mt-24 flex-col gap-4">
      <div>
        <h2 className="text-3xl md:text-4xl">{title}</h2>
        {hint && <p className="mt-1 text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

export function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

/** Turmas como blocos marcáveis (checkbox), usados na ficha e no pedido de aula experimental. */
export function CategoryTiles({ categories, defaultIds = [] }: { categories: Category[]; defaultIds?: string[] }) {
  return (
    <div className="grid gap-2.5 md:grid-cols-2">
      {categories.map((c) => (
        <label
          key={c.id}
          className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-input px-3.5 py-2.5 transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/15"
        >
          <Checkbox name="category_ids" value={c.id} defaultChecked={defaultIds.includes(c.id)} />
          <span className="text-base leading-tight font-semibold">{c.name}</span>
        </label>
      ))}
    </div>
  );
}
