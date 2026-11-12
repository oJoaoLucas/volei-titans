"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveAssociationAction } from "@/app/admin/(protected)/atletas/[id]/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

/** Uso exclusivo da associação (especificação 4.2): capitão e observações da comissão. O atleta não vê. */
export function AssociationPanel({ athleteId, isCaptain, notes }: { athleteId: string; isCaptain: boolean; notes: string | null }) {
  const [pending, start] = useTransition();
  const [dirty, setDirty] = useState(false);
  return (
    <form
      className="flex flex-col gap-3"
      onChange={() => setDirty(true)}
      action={(fd) => start(async () => {
        const r = await saveAssociationAction(athleteId, fd);
        if (r.ok) { toast.success("Salvo."); setDirty(false); } else toast.error(r.error ?? "Não deu pra salvar.");
      })}
    >
      <label className="flex items-center gap-2.5 text-sm font-semibold">
        <input type="checkbox" name="is_captain" defaultChecked={isCaptain} className="size-5 accent-primary" />
        Capitão do time
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Observações da comissão
        <Textarea name="staff_notes" defaultValue={notes ?? ""} maxLength={2000} className="font-normal"
          placeholder="Só a comissão vê. Ex.: combinado de pagamento, posição que quer treinar" />
      </label>
      <Button type="submit" variant="outline" className="self-start" disabled={pending || !dirty}>
        {pending ? "Salvando..." : "Salvar"}
      </Button>
    </form>
  );
}
