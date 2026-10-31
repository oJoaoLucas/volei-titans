"use client";

import { Trash } from "@phosphor-icons/react/dist/ssr";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteEventAction } from "@/app/admin/(protected)/agenda/actions";

/** Tira um evento da agenda (com confirmação). */
export function RemoveEventButton({ id, name }: { id: string; name: string }) {
  return (
    <ConfirmButton
      variant="ghost"
      className="h-9 w-9 shrink-0 px-0 text-muted-foreground"
      label={`Remover: ${name}`}
      title="Remover da agenda?"
      description="O evento some da agenda para toda a comissão."
      confirmLabel="Remover"
      successMessage="Removido da agenda."
      onConfirm={() => deleteEventAction(id)}
    >
      <Trash className="size-5" />
    </ConfirmButton>
  );
}
