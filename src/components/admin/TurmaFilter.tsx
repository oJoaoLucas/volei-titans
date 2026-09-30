"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Category } from "@/lib/types";

/** Filtro de turma que guarda a escolha na URL (?categoria=) mantendo os outros filtros. */
export function TurmaFilter({ categories, className }: { categories: Category[]; className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (
    <Select
      defaultValue={searchParams.get("categoria") ?? "todas"}
      onValueChange={(value) => {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("pagina"); // a lista recomeça na primeira página
        if (value === "todas") params.delete("categoria");
        else params.set("categoria", value);
        router.push(`${pathname}?${params.toString()}`);
      }}
    >
      <SelectTrigger className={className ?? "w-full sm:w-72"} aria-label="Turma">
        <SelectValue placeholder="Turma" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="todas">Todas as turmas</SelectItem>
        {categories.map((c) => (
          <SelectItem key={c.id} value={c.id}>
            {c.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
