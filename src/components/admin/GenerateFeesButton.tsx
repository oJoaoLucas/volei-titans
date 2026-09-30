"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Sparkle } from "@phosphor-icons/react/dist/ssr";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { generateFeesAction } from "@/app/admin/(protected)/mensalidades/actions";

/**
 * Gera a mensalidade do mês para os atletas ativos que ainda não têm. Antes de criar, explica o alcance
 * (quantos atletas, qual valor) e só cria depois da confirmação; o botão trava enquanto processa.
 */
export function GenerateFeesButton({
  yyyyMm,
  monthLabel,
  missingCount,
  defaultAmount,
  dueDay,
}: {
  yyyyMm: string;
  monthLabel: string;
  /** atletas ativos que ainda não têm mensalidade nesse mês */
  missingCount: number;
  defaultAmount: string;
  dueDay: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function generate() {
    startTransition(async () => {
      try {
        const result = await generateFeesAction(yyyyMm);
        if (result.created > 0) toast.success(`${result.created} mensalidade(s) gerada(s)!`);
        else toast.info("Todo mundo já tem mensalidade nesse mês.");
        setOpen(false);
        router.refresh();
      } catch {
        toast.error("Não deu pra gerar agora. Tente de novo.");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !isPending && setOpen(next)}>
      <AlertDialogTrigger asChild>
        <Button variant="outline">
          <Sparkle className="size-4" /> Gerar mensalidades do mês
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Gerar mensalidades de {monthLabel}?</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="flex flex-col gap-2">
              {missingCount > 0 ? (
                <p>
                  Vai criar a mensalidade de <strong>{missingCount}</strong> {missingCount === 1 ? "atleta ativo" : "atletas ativos"} que
                  ainda não {missingCount === 1 ? "tem" : "têm"} cobrança neste mês.
                </p>
              ) : (
                <p>Todos os atletas ativos já têm mensalidade neste mês, então nada novo será criado.</p>
              )}
              <p>
                Valor padrão de R$ {Number(defaultAmount).toFixed(2).replace(".", ",")}, vencendo todo dia {dueDay}. Quem tem valor ou dia próprio na
                ficha usa o dele. Mensalidades que já existem não mudam.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <Button onClick={generate} disabled={isPending || missingCount === 0}>
            {isPending ? "Gerando..." : missingCount > 0 ? `Gerar para ${missingCount}` : "Nada a gerar"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
