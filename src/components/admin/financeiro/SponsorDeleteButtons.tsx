"use client";

import { useRouter } from "next/navigation";
import { Pause, Play, Trash } from "@phosphor-icons/react/dist/ssr";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deletePaymentAction, deleteSponsorAction, setSponsorActiveAction } from "@/app/admin/(protected)/patrocinadores/actions";

/**
 * Inativar é o caminho normal: os pagamentos continuam no caixa dos meses passados.
 * Apagar só aparece para quem nunca pagou (cadastro feito por engano).
 */
export function DeleteSponsorButton({ id, name, paymentCount, active }: { id: string; name: string; paymentCount: number; active: boolean }) {
  const router = useRouter();
  return (
    <>
      <ConfirmButton
        variant="outline"
        title={active ? `Inativar ${name}?` : `Reativar ${name}?`}
        description={
          active
            ? "Sai da lista de ativos. Os pagamentos e comprovantes continuam no caixa e na prestação de contas. Dá pra reativar quando quiser."
            : "Volta para a lista de patrocinadores ativos."
        }
        confirmLabel={active ? "Inativar" : "Reativar"}
        successMessage={active ? "Patrocinador inativado." : "Patrocinador reativado."}
        onConfirm={async () => {
          await setSponsorActiveAction(id, !active);
          router.refresh();
        }}
      >
        {active ? <Pause className="size-4" /> : <Play className="size-4" />} {active ? "Inativar" : "Reativar"}
      </ConfirmButton>
      {paymentCount === 0 && (
        <ConfirmButton
          variant="outline"
          className="text-destructive"
          title={`Apagar ${name}?`}
          description="Apaga o patrocinador e o logo. Não dá pra desfazer."
          confirmLabel="Apagar"
          successMessage="Patrocinador apagado."
          onConfirm={async () => {
            await deleteSponsorAction(id);
            router.replace("/admin/patrocinadores");
          }}
        >
          <Trash className="size-4" /> Apagar
        </ConfirmButton>
      )}
    </>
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
