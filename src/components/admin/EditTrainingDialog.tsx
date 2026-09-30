"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PencilSimple } from "@phosphor-icons/react/dist/ssr";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateTrainingAction } from "@/app/admin/(protected)/chamada/[id]/actions";

/** Edita a data da chamada e, se quiser, marca o técnico (por enquanto, o pessoal da Comissão Técnica). */
export function EditTrainingDialog({
  trainingId,
  date,
  coachId,
  coaches,
}: {
  trainingId: string;
  date: string;
  coachId: string | null;
  coaches: { id: string; full_name: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [newDate, setNewDate] = useState(date);
  const [coach, setCoach] = useState(coachId ?? "none");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function save() {
    if (!newDate) {
      setError("Escolha a data da chamada.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await updateTrainingAction(trainingId, { date: newDate, coachId: coach === "none" ? null : coach });
      if (!result.ok) {
        setError(result.error ?? "Não deu pra salvar agora.");
        return;
      }
      toast.success("Chamada atualizada!");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setNewDate(date);
          setCoach(coachId ?? "none");
          setError(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <PencilSimple className="size-4" /> Editar chamada
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar chamada</DialogTitle>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!isPending) save();
          }}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="training-date">Data da chamada</Label>
            <Input id="training-date" type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
            <p className="text-sm text-muted-foreground">As presenças já marcadas continuam valendo na nova data.</p>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="training-coach">Técnico (opcional)</Label>
            {coaches.length > 0 ? (
              <Select value={coach} onValueChange={setCoach}>
                <SelectTrigger id="training-coach" aria-label="Técnico">
                  <SelectValue placeholder="Sem técnico" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem técnico</SelectItem>
                  {coaches.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="rounded-xl bg-secondary px-4 py-3 text-sm text-muted-foreground">
                Ninguém na turma Comissão Técnica ainda. Cadastre e aprove as pessoas nessa turma para escolher aqui.
              </p>
            )}
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 font-semibold text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
