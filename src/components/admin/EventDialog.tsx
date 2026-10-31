"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PencilSimple, Plus } from "@phosphor-icons/react/dist/ssr";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createEventAction, updateEventAction } from "@/app/admin/(protected)/agenda/actions";
import type { TeamEvent } from "@/lib/types";

type Field = "title" | "date" | "location" | "city" | "form";

/** Cria um evento na agenda ou, com `event`, edita um que já existe. */
export function EventDialog({ event }: { event?: TeamEvent }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(event?.title ?? "");
  const [date, setDate] = useState(event?.event_date ?? "");
  const [time, setTime] = useState(event?.event_time?.slice(0, 5) ?? "");
  const [location, setLocation] = useState(event?.location ?? "");
  const [city, setCity] = useState(event?.city ?? "Araras");
  const [notes, setNotes] = useState(event?.notes ?? "");
  const [error, setError] = useState<{ field: Field; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  // ao fechar sem salvar, volta ao que estava (no editar) ou limpa (no novo)
  function reset() {
    setTitle(event?.title ?? "");
    setDate(event?.event_date ?? "");
    setTime(event?.event_time?.slice(0, 5) ?? "");
    setLocation(event?.location ?? "");
    setCity(event?.city ?? "Araras");
    setNotes(event?.notes ?? "");
    setError(null);
  }

  function submit() {
    if (title.trim().length < 2) return setError({ field: "title", message: "Escreva o nome do evento." });
    if (!date) return setError({ field: "date", message: "Escolha a data." });
    if (location.trim().length < 2) return setError({ field: "location", message: "Escreva o local." });
    if (city.trim().length < 2) return setError({ field: "city", message: "Escreva a cidade." });
    setError(null);

    startTransition(async () => {
      const input = { title, event_date: date, event_time: time, location, city, notes };
      const result = event ? await updateEventAction(event.id, input) : await createEventAction(input);
      if (!result.ok) {
        setError({ field: "form", message: result.error ?? "Não deu pra salvar agora." });
        return;
      }
      toast.success(event ? "Evento atualizado!" : "Evento na agenda!");
      setOpen(false);
      if (!event) reset();
      router.refresh();
    });
  }

  const fieldError = (field: Field) =>
    error?.field === field ? (
      <p id={`event-${field}-error`} role="alert" className="text-sm font-semibold text-destructive">
        {error.message}
      </p>
    ) : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        {event ? (
          <Button type="button" variant="outline" size="sm">
            <PencilSimple className="size-4" /> Editar
          </Button>
        ) : (
          <Button type="button">
            <Plus className="size-4" weight="bold" /> Novo evento
          </Button>
        )}
      </DialogTrigger>
      {/* rolagem própria: com o teclado do celular aberto o fim do formulário continua alcançável */}
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{event ? "Editar evento" : "Novo evento"}</DialogTitle>
        </DialogHeader>

        <form
          className="flex flex-col gap-3"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!isPending) submit();
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="event-title">Evento</Label>
            <Input
              id="event-title"
              value={title}
              maxLength={80}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error?.field === "title") setError(null);
              }}
              placeholder="Ex: Amistoso contra o Leme"
              aria-invalid={error?.field === "title"}
              aria-describedby={error?.field === "title" ? "event-title-error" : undefined}
            />
            {fieldError("title")}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_9rem] sm:gap-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="event-date">Data</Label>
              <Input
                id="event-date"
                type="date"
                className="w-full min-w-0 appearance-none text-left"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (error?.field === "date") setError(null);
                }}
                aria-invalid={error?.field === "date"}
                aria-describedby={error?.field === "date" ? "event-date-error" : undefined}
              />
              {fieldError("date")}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="event-time">
                Horário <span className="font-normal text-muted-foreground">(opcional)</span>
              </Label>
              <Input
                id="event-time"
                type="time"
                className="w-full min-w-0 appearance-none text-left"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="event-location">Local</Label>
            <Input
              id="event-location"
              value={location}
              maxLength={160}
              onChange={(e) => {
                setLocation(e.target.value);
                if (error?.field === "location") setError(null);
              }}
              placeholder="Ex: Ginásio Municipal, Rua das Flores, 100"
              aria-invalid={error?.field === "location"}
              aria-describedby={error?.field === "location" ? "event-location-error" : undefined}
            />
            {fieldError("location")}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="event-city">Cidade</Label>
            <Input
              id="event-city"
              value={city}
              maxLength={60}
              onChange={(e) => {
                setCity(e.target.value);
                if (error?.field === "city") setError(null);
              }}
              aria-invalid={error?.field === "city"}
              aria-describedby={error?.field === "city" ? "event-city-error" : undefined}
            />
            {fieldError("city")}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="event-notes">
              Observações <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Textarea
              id="event-notes"
              value={notes}
              maxLength={1000}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-16"
              placeholder="Horário de saída, ponto de encontro, uniforme, quem vai..."
            />
          </div>

          {error?.field === "form" && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 font-semibold text-destructive">
              {error.message}
            </p>
          )}

          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Salvando..." : event ? "Salvar" : "Colocar na agenda"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
