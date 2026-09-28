"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Sparkle } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { generateFeesAction } from "@/app/admin/(protected)/mensalidades/actions";

export function GenerateFeesButton({ yyyyMm }: { yyyyMm: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          const result = await generateFeesAction(yyyyMm);
          if (result.created > 0) {
            toast.success(`${result.created} mensalidade(s) gerada(s)!`);
          } else {
            toast.info("Todo mundo já tem mensalidade esse mês.");
          }
          router.refresh();
        });
      }}
    >
      <Sparkle className="size-4" />
      {isPending ? "Gerando..." : "Gerar mensalidades do mês"}
    </Button>
  );
}
