"use client";

import { useTransition, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, type buttonVariants } from "@/components/ui/button";
import type { VariantProps } from "class-variance-authority";
import { toast } from "sonner";

/**
 * Botão com confirmação antes de rodar uma ação irreversível (excluir,
 * inativar, recusar). Sempre pede "tem certeza?" antes de agir — regra do
 * PROMPT-titans-claude-code.md ("Confirmação antes de excluir/inativar").
 */
export function ConfirmButton({
  onConfirm,
  title,
  description,
  confirmLabel = "Confirmar",
  successMessage = "Feito!",
  errorMessage = "Não deu pra fazer isso agora. Tente de novo.",
  children,
  variant = "outline",
  className,
  label,
}: {
  onConfirm: () => Promise<void>;
  title: string;
  description?: string;
  confirmLabel?: string;
  successMessage?: string;
  errorMessage?: string;
  children: ReactNode;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  className?: string;
  /** nome do botão para leitor de tela (obrigatório quando o botão só tem ícone) */
  label?: string;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant={variant} className={className} aria-label={label} title={label}>
          {children}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={() => {
              startTransition(async () => {
                try {
                  await onConfirm();
                  toast.success(successMessage);
                } catch {
                  toast.error(errorMessage);
                }
              });
            }}
          >
            {isPending ? "Aguarde..." : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
