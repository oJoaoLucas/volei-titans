"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { CircleNotch, MagnifyingGlass, X } from "@phosphor-icons/react/dist/ssr";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Category } from "@/lib/types";

const SORTS = [
  { value: "nome", label: "Nome (A a Z)" },
  { value: "recentes", label: "Cadastro mais recente" },
  { value: "idade", label: "Idade (mais velho primeiro)" },
];

/** Busca (com atraso para não consultar a cada letra), turma e ordenação. Tudo vai para o endereço da página. */
export function AthleteFilterBar({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function updateParam(key: string, value: string, replace = false) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    startTransition(() => {
      const href = `${pathname}?${params.toString()}`;
      if (replace) router.replace(href);
      else router.push(href);
    });
  }

  // se o endereço mudar por fora (ex.: "Limpar filtros"), a caixa acompanha
  const urlQuery = searchParams.get("q") ?? "";
  const [seenUrlQuery, setSeenUrlQuery] = useState(urlQuery);
  if (seenUrlQuery !== urlQuery) {
    setSeenUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="flex flex-col gap-2 md:flex-row">
      <div className="relative flex-1">
        <label htmlFor="athlete-search" className="sr-only">
          Buscar atleta por nome
        </label>
        <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="athlete-search"
          type="search"
          name="q"
          value={query}
          autoComplete="off"
          onChange={(e) => {
            const value = e.target.value;
            setQuery(value);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => updateParam("q", value.trim(), true), 350);
          }}
          placeholder="Buscar por nome"
          className="px-11 [&::-webkit-search-cancel-button]:hidden"
        />
        {isPending ? (
          <CircleNotch className="absolute top-1/2 right-3.5 size-5 -translate-y-1/2 animate-spin text-muted-foreground" />
        ) : (
          query && (
            <button
              type="button"
              aria-label="Limpar busca"
              onClick={() => {
                setQuery("");
                clearTimeout(timer.current);
                updateParam("q", "", true);
              }}
              className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" weight="bold" />
            </button>
          )
        )}
      </div>
      <Select
        defaultValue={searchParams.get("categoria") ?? "todas"}
        onValueChange={(value) => updateParam("categoria", value === "todas" ? "" : value)}
      >
        <SelectTrigger className="md:w-52" aria-label="Filtrar por turma">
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
      <Select
        defaultValue={searchParams.get("ordem") ?? "nome"}
        onValueChange={(value) => updateParam("ordem", value === "nome" ? "" : value)}
      >
        <SelectTrigger className="md:w-60" aria-label="Ordenar por">
          <SelectValue placeholder="Ordenar" />
        </SelectTrigger>
        <SelectContent>
          {SORTS.map((s) => (
            <SelectItem key={s.value} value={s.value}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
