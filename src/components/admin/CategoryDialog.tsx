"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { PencilSimple, Plus } from "@phosphor-icons/react/dist/ssr";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WeekdayPicker } from "@/components/admin/WeekdayPicker";
import {
  createCategoryAction,
  updateCategoryAction,
  type CategoryFormState,
} from "@/app/admin/(protected)/categorias/actions";
import type { Category } from "@/lib/types";

const initialState: CategoryFormState = { error: null, ok: false };

export function CategoryDialog({ category }: { category?: Category }) {
  const [open, setOpen] = useState(false);
  const action = category ? updateCategoryAction.bind(null, category.id) : createCategoryAction;
  // fecha o diálogo assim que a action volta com sucesso (antes era um useEffect olhando state.ok)
  const [state, formAction, isPending] = useActionState(async (prev: CategoryFormState, formData: FormData) => {
    const result = await action(prev, formData);
    if (result.ok) {
      toast.success("Salvo!");
      setOpen(false);
    }
    return result;
  }, initialState);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {category ? (
          <Button variant="outline" size="sm">
            <PencilSimple className="size-4" /> Editar
          </Button>
        ) : (
          <Button size="lg" className="w-full">
            <Plus className="size-5" /> Nova categoria
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? "Editar categoria" : "Nova categoria"}</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Nome</Label>
            <Input
              id="name"
              name="name"
              placeholder="Ex: Feminino"
              defaultValue={category?.name}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Dias de treino</Label>
            <WeekdayPicker defaultValue={category?.training_days} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="training_time">Horário</Label>
            <Input
              id="training_time"
              name="training_time"
              type="time"
              className="w-full min-w-0 appearance-none text-left"
              defaultValue={category?.training_time ?? undefined}
            />
          </div>

          {state.error && (
            <p role="alert" className="text-base font-semibold text-destructive">
              {state.error}
            </p>
          )}

          <DialogFooter>
            <Button type="submit" size="lg" className="w-full" disabled={isPending}>
              {isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
