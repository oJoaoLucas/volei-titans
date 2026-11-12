"use client";

import { useRef, useState } from "react";
import imageCompression from "browser-image-compression";
import { Camera, FilePdf, Paperclip, X } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";

/**
 * Anexo de comprovante (ou logo) para os formulários do financeiro. Abre a câmera do celular ou a galeria;
 * foto é reduzida no celular (~0,6 MB, 1800 px) antes de ir para o formulário; PDF vai como está.
 * O arquivo entra no `name` do formulário (input escondido), então funciona com `<form action>`.
 */
export function ReceiptInput({
  name = "comprovante",
  label = "Comprovante",
  imageOnly = false,
  current,
  onBusy,
  className,
}: {
  name?: string;
  label?: string;
  /** logo: só imagem, sem PDF */
  imageOnly?: boolean;
  /** link do arquivo que já existe (mostra "já tem anexo") */
  current?: string | null;
  /** avisa enquanto a foto está sendo reduzida (para travar o botão de salvar) */
  onBusy?: (busy: boolean) => void;
  className?: string;
}) {
  const hidden = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; preview: string | null; pdf: boolean } | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick(f: File | undefined) {
    if (!f) return;
    setError(null);
    const pdf = f.type === "application/pdf";
    if (pdf && imageOnly) return setError("O logo precisa ser imagem.");
    if (!pdf && !f.type.startsWith("image/")) return setError(imageOnly ? "Escolha uma imagem." : "Escolha uma foto ou um PDF.");
    setWorking(true);
    onBusy?.(true);
    try {
      let out: File = f;
      if (!pdf) {
        const small = await imageCompression(f, { maxSizeMB: imageOnly ? 0.3 : 0.6, maxWidthOrHeight: imageOnly ? 800 : 1800, useWebWorker: true, fileType: imageOnly && f.type === "image/png" ? "image/png" : "image/jpeg" });
        out = new File([small], imageOnly && f.type === "image/png" ? "logo.png" : "comprovante.jpg", { type: small.type });
      }
      if (out.size > 4 * 1024 * 1024) throw new Error("grande");
      const dt = new DataTransfer();
      dt.items.add(out);
      if (hidden.current) hidden.current.files = dt.files;
      setFile({ name: f.name, preview: pdf ? null : URL.createObjectURL(out), pdf });
    } catch {
      setError("Não deu pra preparar o arquivo (máximo 4 MB). Tente outra foto.");
      if (hidden.current) hidden.current.value = "";
      setFile(null);
    } finally {
      setWorking(false);
      onBusy?.(false);
    }
  }

  function clear() {
    if (hidden.current) hidden.current.value = "";
    setFile(null);
  }

  const accept = imageOnly ? "image/*" : "image/*,application/pdf";
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-sm font-semibold">{label} <span className="font-normal text-muted-foreground">(opcional)</span></span>
      {/* o que vai no formulário */}
      <input ref={hidden} type="file" name={name} accept={accept} className="hidden" tabIndex={-1} aria-hidden="true" />
      {file ? (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-secondary/40 p-2">
          {file.preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- prévia local (blob:)
            <img src={file.preview} alt="" className="size-14 rounded-lg object-cover" />
          ) : (
            <span className="flex size-14 items-center justify-center rounded-lg bg-card"><FilePdf className="size-7 text-destructive" /></span>
          )}
          <span className="min-w-0 flex-1 truncate text-sm">{file.name}</span>
          <button type="button" onClick={clear} aria-label="Tirar anexo" className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-card">
            <X className="size-5" />
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <label className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-input bg-card text-sm font-bold">
            <Camera className="size-5" /> {working ? "Preparando..." : imageOnly ? "Tirar foto" : "Foto"}
            <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={working} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <label className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-input bg-card text-sm font-bold">
            <Paperclip className="size-5" /> {imageOnly ? "Da galeria" : "Arquivo ou PDF"}
            <input type="file" accept={accept} className="sr-only" disabled={working} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
      )}
      {current && !file && <a href={current} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary underline">Ver o anexo atual</a>}
      {error && <span role="alert" className="text-xs font-semibold text-destructive">{error}</span>}
    </div>
  );
}
