"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import imageCompression from "browser-image-compression";
import { FileArrowUp } from "@phosphor-icons/react/dist/ssr";
import { uploadCertificateAction, type FichaFormState } from "@/app/atleta/ficha-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initial: FichaFormState = { error: null };

/** Envio do atestado depois da ficha. Foto do celular é reduzida antes de subir (limite 4 MB). */
export function CertificateForm() {
  const [state, formAction, isPending] = useActionState(uploadCertificateAction, initial);
  const [msg, setMsg] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return setMsg(null);
    setMsg(`Arquivo: ${file.name}`);
    if (!file.type.startsWith("image/")) return;
    try {
      setMsg("Preparando a foto...");
      const small = await imageCompression(file, { maxSizeMB: 1.5, maxWidthOrHeight: 2200, useWebWorker: true, fileType: "image/jpeg" });
      const dt = new DataTransfer();
      dt.items.add(new File([small], "atestado.jpg", { type: "image/jpeg" }));
      input.files = dt.files;
      setMsg(`Foto pronta: ${file.name}`);
    } catch {
      setMsg(`Arquivo: ${file.name}`);
    }
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label htmlFor="atestado" className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-field border border-dashed border-input font-bold">
        <FileArrowUp className="size-6" /> Escolher arquivo ou tirar foto
      </label>
      <input id="atestado" name="atestado" type="file" accept="image/*,application/pdf" required className="sr-only" onChange={onFile} />
      {msg && <p className="text-sm text-muted-foreground">{msg}</p>}
      <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="doctor_name">Médico(a)</Label>
          <Input id="doctor_name" name="doctor_name" className="h-10" />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="doctor_crm">CRM</Label>
          <Input id="doctor_crm" name="doctor_crm" className="h-10" />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="issued_on">Data do atestado</Label>
        <Input id="issued_on" name="issued_on" type="date" className="h-10 w-full min-w-0 appearance-none text-left" />
      </div>
      {state.error && <p role="alert" className="rounded-xl bg-destructive/15 px-3.5 py-2.5 text-sm font-semibold text-destructive">{state.error}</p>}
      <div className="flex gap-2">
        <Button type="submit" variant="gold" size="lg" className="h-10 min-w-0 flex-1" disabled={isPending}>
          {isPending ? "Enviando..." : "Enviar atestado"}
        </Button>
        <Button asChild variant="outline" size="lg" className="h-10">
          <Link href="/atleta">Voltar</Link>
        </Button>
      </div>
    </form>
  );
}
