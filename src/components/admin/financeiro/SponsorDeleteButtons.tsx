"use client";

import { useRouter } from "next/navigation";
import { Trash } from "@phosphor-icons/react/dist/ssr";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deletePaymentAction, deleteSponsorAction } from "@/app/admin/(protected)/patrocinadores/actions";

export function DeleteSponsorButton({ id, name, paymentCount }: { id: string; name: string; paymentCount: number }) {
  const router = useRouter();
  return (
    <ConfirmButton
      variant="outline"
      className="text-destructive"
      title={`Apagar ${name}?`}
      description={
        paymentCount > 0
          ? `Isso apaga também os ${paymentCount} pagamentos registrados e todos os comprovantes e o logo. Não dá pra desfazer.`
          : "Apaga o patrocinador e o logo. Não dá pra desfazer."
      }
      confirmLabel="Apagar"
      successMessage="Patrocinador apagado."
      onConfirm={async () => {
        await deleteSponsorAction(id);
        router.replace("/admin/patrocinadores");
      }}
    >
      <Trash className="size-4" /> Apagar
    </ConfirmButton>
  );
}

export function DeletePaymentButton({ sponsorId, paymentId }: { sponsorId: string; paymentId: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      variant="ghost"
      className="h-9 px-3 text-sm text-destructive"
      title="Apagar este pagamento?"
      description="O registro e o comprovante anexado são apagados. Não dá pra desfazer."
      confirmLabel="Apagar"
      successMessage="Pagamento apagado."
      label="Apagar pagamento"
      onConfirm={async () => {
        await deletePaymentAction(sponsorId, paymentId);
        router.refresh();
      }}
    >
      <Trash className="size-4" /> Apagar
    </ConfirmButton>
  );
}
