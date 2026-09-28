"use client";

import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createTrainingAction, type TrainingFormState } from "@/app/admin/(protected)/treinos/actions";
import { todayInSaoPaulo } from "@/lib/utils/format";
import type { Category } from "@/lib/types";

const initialState: TrainingFormState = { error: null, ok: false };

export function NewTrainingDialog({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(createTrainingAction, initialState);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full">
          <Plus className="size-5" /> Novo treino
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo treino</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="date">Data</Label>
            <Input id="date" name="date" type="date" defaultValue={todayInSaoPaulo()} required />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="category_id">Categoria</Label>
            <Select name="category_id" defaultValue="todas">
              <SelectTrigger id="category_id" className="w-full">
                <SelectValue placeholder="Todas as categorias" />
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
          </div>

          {state.error && (
            <p role="alert" className="text-base font-semibold text-destructive">
              {state.error}
            </p>
          )}

          <DialogFooter>
            <Button type="submit" size="lg" className="w-full" disabled={isPending}>
              {isPending ? "Abrindo..." : "Abrir chamada"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
