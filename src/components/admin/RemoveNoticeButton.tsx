"use client";

import { Trash } from "@phosphor-icons/react/dist/ssr";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteNoticeAction } from "@/app/admin/(protected)/avisos/actions";

/** Tira um item do quadro da equipe (com confirmação). */
export function RemoveNoticeButton({ id, name }: { id: string; name: string }) {
  return (
    <ConfirmButton
      variant="ghost"
      className="h-10 w-10 shrink-0 px-0 text-muted-foreground"
      label={`Remover: ${name}`}
      title="Remover do quadro?"
      description="Ele some do quadro para toda a equipe."
      confirmLabel="Remover"
      successMessage="Removido do quadro."
      onConfirm={() => deleteNoticeAction(id)}
    >
      <Trash className="size-5" />
    </ConfirmButton>
  );
}
