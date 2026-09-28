"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Category } from "@/lib/types";

export function MonthCategoryFilter({
  categories,
  monthParam = "mes",
  defaultMonth,
  hideCategory = false,
}: {
  categories: Category[];
  monthParam?: string;
  defaultMonth?: string;
  hideCategory?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Input
        type="month"
        defaultValue={searchParams.get(monthParam) ?? defaultMonth}
        onChange={(e) => updateParam(monthParam, e.target.value)}
        className="sm:w-48"
      />
      {!hideCategory && (
        <Select
          defaultValue={searchParams.get("categoria") ?? "todas"}
          onValueChange={(value) => updateParam("categoria", value === "todas" ? "" : value)}
        >
          <SelectTrigger className="sm:w-52">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as categorias</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}
