"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { toggleCategoryActiveAction } from "@/app/admin/(protected)/categorias/actions";

export function ActiveToggle({ categoryId, active }: { categoryId: string; active: boolean }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Switch
      className="after:-inset-y-3"
      checked={active}
      disabled={isPending}
      aria-label={active ? "Categoria ativa" : "Categoria inativa"}
      onCheckedChange={(checked) => {
        startTransition(async () => {
          try {
            await toggleCategoryActiveAction(categoryId, checked);
            toast.success(checked ? "Categoria ativada" : "Categoria desativada");
          } catch {
            toast.error("Não deu pra atualizar agora.");
          }
        });
      }}
    />
  );
}
