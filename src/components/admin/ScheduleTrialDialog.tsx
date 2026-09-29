"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarBlank } from "@phosphor-icons/react/dist/ssr";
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
import { Textarea } from "@/components/ui/textarea";
import { scheduleTrialAction } from "@/app/admin/(protected)/experimentais/actions";
import type { TrialRequest } from "@/lib/types";

/** Marca ou remarca a aula experimental (data + anotação). */
export function ScheduleTrialDialog({
  trial,
  today,
  label,
  variant = "default",
  className,
}: {
  trial: TrialRequest;
  today: string;
  label: string;
  variant?: "default" | "ghost" | "outline";
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(trial.scheduled_date ?? "");
  const [note, setNote] = useState(trial.admin_note ?? "");
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant={variant} className={className}>
          <CalendarBlank className="size-5" weight="bold" /> {label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Aula experimental de {trial.full_name.split(" ")[0]}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`trial-date-${trial.id}`}>Dia da aula</Label>
            <Input
              id={`trial-date-${trial.id}`}
              type="date"
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`trial-note-${trial.id}`}>Anotação (opcional)</Label>
            <Textarea
              id={`trial-note-${trial.id}`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex: turma, horário combinado, nível de experiência"
              maxLength={500}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={isPending || !date}
            onClick={() => {
              startTransition(async () => {
                const result = await scheduleTrialAction(trial.id, { date, note });
                if (!result.ok) {
                  toast.error(result.error ?? "Não deu pra salvar agora.");
                  return;
                }
                toast.success("Aula marcada!");
                setOpen(false);
                router.refresh();
              });
            }}
          >
            {isPending ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
