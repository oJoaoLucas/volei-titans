"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PencilSimple, Plus } from "@phosphor-icons/react/dist/ssr";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ReceiptInput } from "@/components/admin/ReceiptInput";
import { SponsorLogo } from "@/components/admin/financeiro/SponsorLogo";
import { saveSponsorAction } from "@/app/admin/(protected)/patrocinadores/actions";
import { formatPhoneInput } from "@/lib/utils/format";
import type { Sponsor } from "@/lib/data/finance";

/** Cadastra um patrocinador ou, com `sponsor`, edita um que já existe. */
export function SponsorDialog({ sponsor, logoUrl }: { sponsor?: Sponsor; logoUrl?: string | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(sponsor?.name ?? "");
  const [contactName, setContactName] = useState(sponsor?.contact_name ?? "");
  const [contactPhone, setContactPhone] = useState(sponsor?.contact_phone ?? "");
  const [notes, setNotes] = useState(sponsor?.notes ?? "");
  const [active, setActive] = useState(sponsor?.active ?? true);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  // o ReceiptInput guarda o arquivo escolhido; esta chave o limpa ao fechar sem salvar
  const [formKey, setFormKey] = useState(0);

  function reset() {
    setName(sponsor?.name ?? "");
    setContactName(sponsor?.contact_name ?? "");
    setContactPhone(sponsor?.contact_phone ?? "");
    setNotes(sponsor?.notes ?? "");
    setActive(sponsor?.active ?? true);
    setRemoveLogo(false);
    setError(null);
    setFormKey((k) => k + 1);
  }

  function submit(form: HTMLFormElement) {
    if (name.trim().length < 2) return setError("Escreva o nome do patrocinador.");
    setError(null);
    const fd = new FormData(form);
    fd.set("active", active ? "1" : "0");
    if (removeLogo) fd.set("remove_logo", "1");
    startTransition(async () => {
      const result = await saveSponsorAction(sponsor?.id ?? null, fd);
      if (!result.ok) return setError(result.error ?? "Não deu pra salvar agora.");
      toast.success(sponsor ? "Patrocinador atualizado!" : "Patrocinador cadastrado!");
      setOpen(false);
      if (!sponsor) reset();
      router.refresh();
    });
  }

  const hasLogo = !!sponsor?.logo_path && !removeLogo;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        {sponsor ? (
          <Button type="button" variant="outline" size="sm">
            <PencilSimple className="size-4" /> Editar
          </Button>
        ) : (
          <Button type="button">
            <Plus className="size-4" weight="bold" /> Novo patrocinador
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{sponsor ? "Editar patrocinador" : "Novo patrocinador"}</DialogTitle>
        </DialogHeader>

        <form
          key={formKey}
          className="flex flex-col gap-3"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!isPending && !busy) submit(e.currentTarget);
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sponsor-name">Nome</Label>
            <Input
              id="sponsor-name"
              name="name"
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Padaria Pão Quente"
            />
          </div>

          <div className="flex flex-col gap-2">
            {hasLogo && (
              <div className="flex items-center gap-3 rounded-xl border border-border bg-secondary/40 p-2">
                <SponsorLogo name={sponsor.name} url={logoUrl} className="size-16" />
                <span className="flex-1 text-sm">Logo atual</span>
                <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => setRemoveLogo(true)}>
                  Tirar logo
                </Button>
              </div>
            )}
            {removeLogo && (
              <p className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
                O logo será tirado ao salvar.
                <button type="button" className="font-semibold text-primary underline" onClick={() => setRemoveLogo(false)}>
                  Desfazer
                </button>
              </p>
            )}
            <ReceiptInput compact name="logo" label={hasLogo ? "Trocar o logo" : "Logo"} imageOnly onBusy={setBusy} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sponsor-contact">
                Contato <span className="font-normal text-muted-foreground">(opcional)</span>
              </Label>
              <Input
                id="sponsor-contact"
                name="contact_name"
                value={contactName}
                maxLength={120}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Quem fala com a gente"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sponsor-phone">
                Telefone <span className="font-normal text-muted-foreground">(opcional)</span>
              </Label>
              <Input
                id="sponsor-phone"
                name="contact_phone"
                type="tel"
                inputMode="tel"
                value={contactPhone}
                maxLength={30}
                onChange={(e) => setContactPhone(formatPhoneInput(e.target.value))}
                placeholder="(19) 99999-9999"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="sponsor-notes">
              Observações <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Textarea
              id="sponsor-notes"
              name="notes"
              value={notes}
              maxLength={1000}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-16"
              placeholder="Combinados, valor mensal, prazo..."
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-secondary/40 px-4 py-3">
            <Label htmlFor="sponsor-active" className="flex-1">
              Patrocinador ativo
            </Label>
            <Switch id="sponsor-active" checked={active} onCheckedChange={setActive} />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 font-semibold text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="submit" disabled={isPending || busy}>
              {isPending ? "Salvando..." : sponsor ? "Salvar" : "Cadastrar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
