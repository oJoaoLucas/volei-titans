"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BellRinging, Megaphone, Plus, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createNoticeAction } from "@/app/admin/(protected)/avisos/actions";
import type { NoticeKind } from "@/lib/types";

const KINDS: { value: NoticeKind; label: string; icon: typeof Megaphone }[] = [
  { value: "aviso", label: "Aviso", icon: Megaphone },
  { value: "lembrete", label: "Lembrete", icon: BellRinging },
  { value: "reuniao", label: "Reunião", icon: UsersThree },
];

/** Cria um aviso, lembrete ou reunião no quadro da equipe. Data e hora são opcionais. */
export function NoticeDialog({ today }: { today: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<NoticeKind>("aviso");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [error, setError] = useState<{ field: "title" | "date" | "form"; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function reset() {
    setKind("aviso");
    setTitle("");
    setBody("");
    setDate("");
    setTime("");
    setError(null);
  }

  function submit() {
    if (title.trim().length < 2) {
      setError({ field: "title", message: "Escreva o que você quer avisar." });
      return;
    }
    if (time && !date) {
      setError({ field: "date", message: "Escolha a data para usar a hora." });
      return;
    }
    setError(null);
    try {
      // marca que fui eu: o aviso "novo item no quadro" em tempo real não deve tocar para quem criou
      sessionStorage.setItem("titans:own-notice", String(Date.now()));
    } catch {
      // sem sessionStorage: segue normal
    }
    startTransition(async () => {
      const result = await createNoticeAction({ kind, title, body, event_date: date, event_time: time });
      if (!result.ok) {
        setError({ field: "form", message: result.error ?? "Não deu pra salvar agora." });
        return;
      }
      toast.success("Colocado no quadro da equipe!");
      setOpen(false);
      reset();
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="secondary">
          <Plus className="size-4" weight="bold" /> Novo
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo no quadro da equipe</DialogTitle>
        </DialogHeader>

        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!isPending) submit();
          }}
        >
          <div role="radiogroup" aria-label="Tipo" className="grid grid-cols-3 gap-2">
            {KINDS.map((k) => {
              const Icon = k.icon;
              const selected = kind === k.value;
              return (
                <button
                  key={k.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setKind(k.value)}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border px-2 text-sm font-bold transition-[transform,background-color,border-color,color] duration-150 ease-out active:scale-[0.97]",
                    selected ? "border-primary bg-primary text-primary-foreground" : "border-input hover:border-muted-foreground/60"
                  )}
                >
                  <Icon className="size-5" weight={selected ? "fill" : "regular"} />
                  {k.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="notice-title">Título</Label>
            <Input
              id="notice-title"
              value={title}
              maxLength={80}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error?.field === "title") setError(null);
              }}
              placeholder={kind === "reuniao" ? "Ex: Reunião da comissão" : kind === "lembrete" ? "Ex: Levar as bolas novas" : "Ex: Quadra fechada no sábado"}
              aria-invalid={error?.field === "title"}
              aria-describedby={error?.field === "title" ? "notice-title-error" : undefined}
            />
            {error?.field === "title" && (
              <p id="notice-title-error" role="alert" className="text-sm font-semibold text-destructive">
                {error.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="notice-body">Detalhes (opcional)</Label>
            <Textarea
              id="notice-body"
              value={body}
              maxLength={500}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Local, pauta, quem precisa fazer o quê..."
            />
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm leading-snug font-medium">
              Quando? (opcional) <span className="font-normal text-muted-foreground">Sem data, fica no quadro até alguém remover. Com data, sai sozinho depois dela.</span>
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_9rem] sm:gap-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="notice-date" className="text-sm text-muted-foreground">
                  Data
                </Label>
                <Input
                  id="notice-date"
                  type="date"
                  className="w-full min-w-0 appearance-none text-left"
                  min={today}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    if (!e.target.value) setTime("");
                    if (error?.field === "date") setError(null);
                  }}
                  aria-invalid={error?.field === "date"}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="notice-time" className="text-sm text-muted-foreground">
                  Hora
                </Label>
                <Input
                  id="notice-time"
                  type="time"
                  className="w-full min-w-0 appearance-none text-left"
                  value={time}
                  disabled={!date}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
            </div>
            {error?.field === "date" && (
              <p role="alert" className="text-sm font-semibold text-destructive">
                {error.message}
              </p>
            )}
          </fieldset>

          {error?.field === "form" && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 font-semibold text-destructive">
              {error.message}
            </p>
          )}

          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Salvando..." : "Colocar no quadro"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
