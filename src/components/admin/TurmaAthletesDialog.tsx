"use client";

import Link from "next/link";
import { Users } from "@phosphor-icons/react/dist/ssr";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";

export type TurmaAthlete = { id: string; full_name: string; phone: string };

/** Contador de atletas da turma; ao tocar abre uma janela com a lista de quem está nela. */
export function TurmaAthletesDialog({
  turmaName,
  athletes,
}: {
  turmaName: string;
  athletes: TurmaAthlete[];
}) {
  const label = `${athletes.length} ${athletes.length === 1 ? "atleta" : "atletas"}`;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="mt-0.5 -ml-2 flex min-h-9 items-center gap-1.5 rounded-full px-2 font-semibold text-primary hover:bg-primary/10"
          aria-label={`Ver os ${label} da turma ${turmaName}`}
        >
          <Users className="size-4" weight="fill" />
          {label}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{turmaName}</DialogTitle>
          <p className="text-muted-foreground">{label} ativos</p>
        </DialogHeader>
        {athletes.length === 0 ? (
          <p className="py-6 text-center text-muted-foreground">Ninguém nessa turma ainda.</p>
        ) : (
          <ul className="-mx-1 max-h-[60vh] divide-y divide-border overflow-y-auto px-1">
            {athletes.map((athlete) => (
              <li key={athlete.id}>
                <Link
                  href={`/admin/atletas/${athlete.id}`}
                  className="flex items-center gap-3 py-2.5 hover:bg-secondary/60"
                >
                  <AthleteAvatar name={athlete.full_name} className="size-10" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{athlete.full_name}</span>
                    <span className="text-sm text-muted-foreground">{athlete.phone}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
