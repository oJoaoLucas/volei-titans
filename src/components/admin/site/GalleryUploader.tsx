"use client";

import { useRef, useState, useTransition } from "react";
import imageCompression from "browser-image-compression";
import { CircleNotch, ImagesSquare, UploadSimple, X } from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uploadGalleryPhotoAction } from "@/app/admin/(protected)/site/actions";
import { GALLERY_TAGS, type GalleryTag } from "@/lib/types";
import { GALLERY_TAG_LABELS } from "./labels";

import { GALLERY_IMAGE_MAX_BYTES, GALLERY_IMAGE_MAX_SIDE } from "@/lib/site/gallery-image-limits";

const MAX_FILES = 30;
type PreparedPhoto = { file: File; width: number; height: number; originalName: string; originalBytes: number; caption: string; preview: string };
const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

/** Comprime antes da seleção terminar. Nunca envia o original se a compressão falhar. */
async function prepare(file: File): Promise<PreparedPhoto> {
  const compressed = await imageCompression(file, {
    maxWidthOrHeight: GALLERY_IMAGE_MAX_SIDE,
    maxSizeMB: GALLERY_IMAGE_MAX_BYTES / (1024 * 1024),
    fileType: "image/webp",
    initialQuality: 0.78,
    useWebWorker: true,
  });
  // Alguns navegadores exportam JPEG quando WebP não está disponível.
  if (!["image/webp", "image/jpeg", "image/png"].includes(compressed.type) || compressed.size > GALLERY_IMAGE_MAX_BYTES) {
    throw new Error("Não foi possível comprimir a foto até 400 KB. Tente exportá-la em JPG ou WebP.");
  }
  const ext = compressed.type === "image/webp" ? "webp" : compressed.type === "image/jpeg" ? "jpg" : "png";
  const out = new File([compressed], `foto.${ext}`, { type: compressed.type });
  const bitmap = await createImageBitmap(out);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  if (Math.max(size.width, size.height) > GALLERY_IMAGE_MAX_SIDE) throw new Error("A foto não foi redimensionada. Escolha outro arquivo.");
  return { file: out, ...size, originalName: file.name, originalBytes: file.size, caption: "", preview: URL.createObjectURL(out) };
}

/**
 * Envio de várias fotos de uma vez. As etiquetas e a data escolhidas valem para o lote inteiro;
 * cada foto sobe sozinha, em sequência, para uma falha não derrubar as outras.
 */
export function GalleryUploader() {
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<PreparedPhoto[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [tags, setTags] = useState<GalleryTag[]>([]);
  const [takenOn, setTakenOn] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [isPending, startTransition] = useTransition();

  async function addFiles(list: FileList | null) {
    if (!list || preparing || isPending) return;
    const images = Array.from(list).filter((f) => f.type.startsWith("image/"));
    const selected = images.slice(0, Math.max(0, MAX_FILES - files.length));
    if (files.length + images.length > MAX_FILES) toast.info(`Dá pra enviar até ${MAX_FILES} fotos por vez.`);
    setPreparing(true);
    const ready: PreparedPhoto[] = [];
    try {
      for (const image of selected) {
        try { ready.push(await prepare(image)); }
        catch (error) { toast.error(`${image.name}: ${error instanceof Error ? error.message : "Não foi possível comprimir. Tente um JPG ou WebP."}`); }
      }
      setFiles((previous) => [...previous, ...ready].slice(0, MAX_FILES));
    } finally { setPreparing(false); }
  }

  function toggleTag(tag: GalleryTag) {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  }

  function send() {
    if (files.length === 0) return;
    startTransition(async () => {
      let ok = 0;
      const failed: string[] = [];
      setProgress({ done: 0, total: files.length });
      for (const [i, ready] of files.entries()) {
        try {
          const data = new FormData();
          data.set("file", ready.file);
          data.set("width", String(ready.width));
          data.set("height", String(ready.height));
          data.set("taken_on", takenOn);
          data.set("caption", ready.caption);
          tags.forEach((t) => data.append("tags", t));
          const result = await uploadGalleryPhotoAction(data);
          if (result.ok) ok++;
          else failed.push(`${ready.originalName}: ${result.error}`);
        } catch {
          failed.push(ready.originalName);
        }
        setProgress({ done: i + 1, total: files.length });
      }
      setProgress(null);
      files.forEach((f) => URL.revokeObjectURL(f.preview));
      setFiles([]);
      if (ok > 0) toast.success(ok === 1 ? "Foto enviada para a galeria." : `${ok} fotos enviadas para a galeria.`);
      if (failed.length > 0) toast.error(`Não deu pra enviar ${failed.length === 1 ? "1 foto" : `${failed.length} fotos`}. ${failed[0]}`);
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
          dragging ? "border-primary bg-primary/5" : "border-border"
        )}
      >
        <ImagesSquare className="size-10 text-primary" weight="duotone" aria-hidden="true" />
        <p className="max-w-[40ch] text-muted-foreground">
          Arraste as fotos pra cá ou escolha no aparelho. Comprimimos cada foto para até 400 KB e 1600px antes do envio, preservando a proporção.
        </p>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <Button type="button" variant="outline" onClick={() => input.current?.click()} disabled={isPending || preparing}>
          <UploadSimple className="size-4" /> Escolher fotos
        </Button>
      </div>

      {preparing && <p role="status" className="text-sm text-muted-foreground">Comprimindo fotos antes do envio...</p>}
      {files.length > 0 && <p role="status" className="text-sm text-muted-foreground">Fotos prontas: {kb(files.reduce((sum, photo) => sum + photo.originalBytes, 0))} → {kb(files.reduce((sum, photo) => sum + photo.file.size, 0))}. Ainda não enviadas.</p>}
      {files.length > 0 && (
        <ul className="flex flex-col gap-3" aria-label="Fotos escolhidas">
          {files.map((f, i) => (
            <li key={`${f.originalName}-${i}`} className="flex items-center gap-3 rounded-xl border border-border p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element -- miniatura local (blob), não passa pelo otimizador */}
              <img src={f.preview} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <p className="flex items-baseline gap-2 text-xs text-muted-foreground">
                  <span className="min-w-0 truncate">{f.originalName}</span>
                  <span className="shrink-0">{kb(f.file.size)}</span>
                </p>
                <Input
                  aria-label={`Legenda de ${f.originalName}`}
                  value={f.caption}
                  maxLength={140}
                  disabled={isPending}
                  placeholder="Legenda (opcional). Ex.: Final contra a MANDIC"
                  onChange={(e) => {
                    const value = e.target.value;
                    setFiles((prev) => prev.map((p, j) => (j === i ? { ...p, caption: value } : p)));
                  }}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(f.preview);
                  setFiles((prev) => prev.filter((_, j) => j !== i));
                }}
                disabled={isPending || preparing}
                aria-label={`Tirar ${f.originalName}`}
                className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-secondary"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-5 md:grid-cols-[1fr_auto]">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">Etiquetas (servem pro filtro da galeria)</legend>
          <div className="flex flex-wrap gap-2">
            {GALLERY_TAGS.map((t) => {
              const on = tags.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleTag(t)}
                  className={cn(
                    "min-h-10 rounded-full border px-4 text-sm font-semibold transition-[background-color,color,border-color,transform] active:scale-[0.97]",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary"
                  )}
                >
                  {GALLERY_TAG_LABELS[t]}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="flex flex-col gap-2">
          <Label htmlFor="taken_on">Data das fotos (opcional)</Label>
          <Input id="taken_on" type="date" value={takenOn} onChange={(e) => setTakenOn(e.target.value)} className="md:w-52" />
        </div>
      </div>

      <Button type="button" onClick={send} disabled={files.length === 0 || isPending || preparing} className="w-full md:w-fit">
        {isPending ? (
          <>
            <CircleNotch className="size-4 animate-spin" />
            {progress ? `Enviando ${Math.min(progress.done + 1, progress.total)} de ${progress.total}...` : "Enviando..."}
          </>
        ) : files.length === 0 ? (
          "Escolha as fotos primeiro"
        ) : (
          `Enviar ${files.length === 1 ? "1 foto" : `${files.length} fotos`}`
        )}
      </Button>
    </div>
  );
}
