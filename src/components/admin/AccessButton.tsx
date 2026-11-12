"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, Key, WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { generateAccessAction, type IssuedAccess } from "@/app/admin/(protected)/acessos/actions";

/** Gera a senha provisória e mostra a mensagem pronta para mandar no WhatsApp. */
export function AccessButton({ athleteId, name, hasAccess }: { athleteId: string; name: string; hasAccess: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [issued, setIssued] = useState<Extract<IssuedAccess, { ok: true }> | null>(null);

  function generate() {
    startTransition(async () => {
      const result = await generateAccessAction(athleteId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setIssued(result);
      router.refresh();
    });
  }

  async function copy() {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued.message);
      toast.success("Mensagem copiada.");
    } catch {
      toast.error("Não deu pra copiar. Use o botão do WhatsApp.");
    }
  }

  const expires = issued
    ? new Date(issued.expiresAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    : "";

  return (
    <>
      <Button type="button" size="sm" variant={hasAccess ? "outline" : "default"} onClick={generate} disabled={isPending} className="w-36">
        <Key className="size-4" /> {isPending ? "Gerando..." : hasAccess ? "Nova senha" : "Gerar acesso"}
      </Button>
      <Dialog open={!!issued} onOpenChange={(open) => !open && setIssued(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Acesso de {name.trim().split(/\s+/)[0]}</DialogTitle>
          </DialogHeader>
          {issued && (
            <div className="flex flex-col gap-4">
              <div className="rounded-xl bg-secondary px-4 py-3 text-center">
                <p className="text-sm font-semibold text-muted-foreground">Senha provisória</p>
                <p className="mt-1 font-mono text-xl font-bold tracking-wider select-all">{issued.password}</p>
                <p className="mt-1 text-sm text-muted-foreground">Vale até {expires}. Só aparece agora.</p>
              </div>
              <p className="text-sm text-muted-foreground">
                Vai para <strong className="text-foreground">{issued.recipient}</strong>. Se a pessoa já tinha senha, a antiga parou de valer.
              </p>
              <div className="flex flex-col gap-2">
                <Button asChild variant="whatsapp" size="lg">
                  <a href={issued.whatsappUrl} target="_blank" rel="noopener noreferrer">
                    <WhatsappLogo className="size-5" weight="fill" /> Mandar no WhatsApp
                  </a>
                </Button>
                <Button type="button" variant="outline" size="lg" onClick={copy}>
                  <Copy className="size-5" /> Copiar mensagem
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
