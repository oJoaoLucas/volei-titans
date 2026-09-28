"use client";

import { useRouter } from "next/navigation";
import { Trash } from "@phosphor-icons/react/dist/ssr";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deletePendingFeesForMonthAction } from "@/app/admin/(protected)/mensalidades/actions";

/** Apaga as mensalidades pendentes do mês (as já pagas não são mexidas). */
export function DeleteMonthFeesButton({ yyyyMm, monthLabel }: { yyyyMm: string; monthLabel: string }) {
  const router = useRouter();

  return (
    <ConfirmButton
      variant="destructive"
      title={`Apagar as pendentes de ${monthLabel}?`}
      description="Todas as mensalidades que ainda não foram pagas desse mês serão apagadas. As que já estão pagas ficam como estão."
      confirmLabel="Apagar pendentes"
      successMessage="Mensalidades pendentes apagadas."
      onConfirm={async () => {
        await deletePendingFeesForMonthAction(yyyyMm);
        router.refresh();
      }}
    >
      <Trash className="size-4" /> Apagar pendentes do mês
    </ConfirmButton>
  );
}
