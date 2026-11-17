"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, CircleNotch, ImageSquare, Plus, UploadSimple } from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createNewsAction, updateNewsAction } from "@/app/admin/(protected)/site/novidades/actions";
import type { SiteNews } from "@/lib/types";
import { todayInSaoPaulo } from "@/lib/utils/format";
import { compressPhoto, type CompressedPhoto } from "./compress-photo";

export type NewsRow = SiteNews & { cover_url: string | null };
export type GalleryChoice = { id: string; url: string; caption: string | null };

type CoverMode = "keep" | "upload" | "gallery" | "none";

const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

/**
 * Criar e editar notícia no mesmo diálogo. Funciona solto (com `trigger`) ou controlado
 * (`open` e `onOpenChange`). O formulário só existe enquanto o diálogo está aberto,
 * então fechar já limpa tudo.
 */
export function NewsDialog({
  photos,
  news,
  trigger,
  open: openProp,
  onOpenChange,
}: {
  photos: GalleryChoice[];
  news?: NewsRow | null;
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [inner, setInner] = useState(false);
  const open = openProp ?? inner;
  const setOpen = (value: boolean) => {
    setInner(value);
    onOpenChange?.(value);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-h-[92dvh] grid-rows-[auto_minmax(0,1fr)_auto] gap-3 sm:max-w-xl">
        {open && <NewsForm photos={photos} news={news ?? null} onClose={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Botão "Nova notícia" do cabeçalho. O gatilho nasce aqui, no cliente: um botão montado na página
 * (servidor) e passado como prop chega ao Radix como referência e quebra o `asChild`.
 */
export function NewNewsButton({ photos }: { photos: GalleryChoice[] }) {
  return (
    <NewsDialog
      photos={photos}
      trigger={
        <Button type="button">
          <Plus className="size-4" /> Nova notícia
        </Button>
      }
    />
  );
}

function NewsForm({ photos, news, onClose }: { photos: GalleryChoice[]; news: NewsRow | null; onClose: () => void }) {
  const router = useRouter();
  const editing = Boolean(news);
  const hasCover = Boolean(news?.cover_path);
  const fileInput = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState(news?.title ?? "");
  const [date, setDate] = useState(news?.news_date ?? todayInSaoPaulo());
  const [summary, setSummary] = useState(news?.summary ?? "");
  const [body, setBody] = useState(news?.body ?? "");
  const [instagram, setInstagram] = useState(news?.instagram_url ?? "");
  const [published, setPublished] = useState(news?.published ?? true);
  const [mode, setMode] = useState<CoverMode>(editing && hasCover ? "keep" : "none");
  const [photo, setPhoto] = useState<(CompressedPhoto & { preview: string; originalBytes: number }) | null>(null);
  const [galleryId, setGalleryId] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);

  const modes: { value: CoverMode; label: string }[] = [
    ...(editing && hasCover ? [{ value: "keep" as const, label: "Manter a capa atual" }] : []),
    { value: "upload", label: "Enviar foto" },
    { value: "gallery", label: "Usar foto da galeria" },
    { value: "none", label: "Sem foto" },
  ];

  async function pickFile(list: FileList | null) {
    const file = list?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    setCompressing(true);
    try {
      const out = await compressPhoto(file);
      if (photo) URL.revokeObjectURL(photo.preview);
      setPhoto({ ...out, preview: URL.createObjectURL(out.file), originalBytes: file.size });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível comprimir. Tente um JPG ou WebP.");
    } finally {
      setCompressing(false);
    }
  }

  function save() {
    if (isPending || compressing) return;
    if (mode === "upload" && !photo) return void toast.error("Escolha a foto da capa.");
    if (mode === "gallery" && !galleryId) return void toast.error("Escolha uma foto da galeria.");

    const data = new FormData();
    data.set("title", title);
    data.set("summary", summary);
    data.set("body", body);
    data.set("news_date", date);
    data.set("instagram_url", instagram);
    if (published) data.set("published", "on");
    if (!(editing && mode === "keep")) data.set("cover_mode", mode);
    if (mode === "upload" && photo) {
      data.set("cover", photo.file);
      data.set("cover_width", String(photo.width));
      data.set("cover_height", String(photo.height));
    }
    if (mode === "gallery" && galleryId) data.set("gallery_photo_id", galleryId);

    startTransition(async () => {
      try {
        const result = news ? await updateNewsAction(news.id, data) : await createNewsAction(data);
        if (!result.ok) {
          toast.error(result.error ?? "Não deu pra salvar agora. Tente de novo.");
          return;
        }
        toast.success(news ? "Notícia atualizada." : "Notícia criada.");
        if (photo) URL.revokeObjectURL(photo.preview);
        onClose();
        router.refresh();
      } catch {
        toast.error("Não deu pra salvar agora. Tente de novo.");
      }
    });
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{editing ? "Editar notícia" : "Nova notícia"}</DialogTitle>
        <DialogDescription>Ela aparece na página Novidades do site.</DialogDescription>
      </DialogHeader>

      <div className="-mx-1 flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain px-1 py-1">
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <Label htmlFor="news_title">Título</Label>
            <span className="text-xs text-muted-foreground">{title.length}/110</span>
          </div>
          <Input id="news_title" value={title} maxLength={110} onChange={(e) => setTitle(e.target.value)} disabled={isPending} />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="news_date">Data</Label>
          <Input
            id="news_date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={isPending}
            className="w-full min-w-0 appearance-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <Label htmlFor="news_summary">Resumo</Label>
            <span className="text-xs text-muted-foreground">{summary.length}/240</span>
          </div>
          <Textarea
            id="news_summary"
            value={summary}
            maxLength={240}
            rows={3}
            onChange={(e) => setSummary(e.target.value)}
            disabled={isPending}
            className="min-h-20 max-h-40"
          />
          <p className="text-xs text-muted-foreground">Aparece no cartão da notícia.</p>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <Label htmlFor="news_body">Texto</Label>
            <span className="text-xs text-muted-foreground">{body.length}/4000</span>
          </div>
          <Textarea
            id="news_body"
            value={body}
            maxLength={4000}
            rows={8}
            onChange={(e) => setBody(e.target.value)}
            disabled={isPending}
            className="min-h-44 max-h-72"
          />
          <p className="text-xs text-muted-foreground">Deixe uma linha em branco entre os parágrafos.</p>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="news_instagram">Link do post no Instagram (opcional)</Label>
          <Input
            id="news_instagram"
            type="url"
            inputMode="url"
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            disabled={isPending}
            placeholder="https://www.instagram.com/p/..."
          />
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-sm font-semibold">Capa</legend>
          <div role="radiogroup" aria-label="Como escolher a capa" className="flex flex-wrap gap-2">
            {modes.map((m) => {
              const on = mode === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={isPending}
                  onClick={() => setMode(m.value)}
                  className={cn(
                    "min-h-10 rounded-full border px-4 text-sm font-semibold transition-[background-color,color,border-color,transform] active:scale-[0.97]",
                    on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary"
                  )}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {mode === "keep" && news?.cover_url && (
            // eslint-disable-next-line @next/next/no-img-element -- prévia da capa atual
            <img src={news.cover_url} alt="Capa atual da notícia" className="aspect-[16/9] w-full rounded-lg bg-muted object-cover" />
          )}

          {mode === "upload" && (
            <div className="flex flex-col gap-2">
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  pickFile(e.target.files);
                  e.target.value = "";
                }}
              />
              <Button type="button" variant="outline" className="w-full sm:w-fit" onClick={() => fileInput.current?.click()} disabled={isPending || compressing}>
                {compressing ? <CircleNotch className="size-4 animate-spin" /> : <UploadSimple className="size-4" />}
                {photo ? "Trocar foto" : "Escolher foto"}
              </Button>
              {compressing && <p role="status" className="text-sm text-muted-foreground">Comprimindo a foto antes do envio...</p>}
              {photo && !compressing && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- prévia local (blob) */}
                  <img src={photo.preview} alt="Prévia da capa" className="aspect-[16/9] w-full rounded-lg bg-muted object-cover" />
                  <p role="status" className="text-sm text-muted-foreground">
                    Foto pronta: {kb(photo.originalBytes)} para {kb(photo.file.size)}. Ainda não enviada.
                  </p>
                </>
              )}
            </div>
          )}

          {mode === "gallery" &&
            (photos.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                A galeria ainda não tem fotos. Envie uma foto nova ou publique sem capa.
              </p>
            ) : (
              <ul className="grid max-h-60 grid-cols-3 gap-2 overflow-y-auto overscroll-contain rounded-lg border border-border p-2 sm:grid-cols-4" aria-label="Fotos da galeria">
                {photos.map((p) => {
                  const on = galleryId === p.id;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        aria-label={p.caption ? `Usar a foto ${p.caption}` : "Usar esta foto"}
                        onClick={() => setGalleryId(p.id)}
                        disabled={isPending}
                        className={cn(
                          "relative block aspect-square w-full overflow-hidden rounded-lg border-2 bg-muted transition-[border-color,transform] active:scale-[0.97]",
                          on ? "border-primary" : "border-transparent hover:border-primary/50"
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- miniatura da galeria */}
                        <img src={p.url} alt="" loading="lazy" className="size-full object-cover" />
                        {on && (
                          <span className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                            <CheckCircle weight="fill" className="size-5" />
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ))}

          {mode === "none" && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <ImageSquare className="size-4 shrink-0" /> A notícia fica sem foto.
            </p>
          )}
        </fieldset>

        <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm font-semibold">
          <Checkbox checked={published} onCheckedChange={(v) => setPublished(v === true)} disabled={isPending} />
          Mostrar no site
        </label>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
          Cancelar
        </Button>
        <Button type="button" onClick={save} disabled={isPending || compressing}>
          {isPending && <CircleNotch className="size-4 animate-spin" />}
          {isPending ? "Salvando..." : "Salvar"}
        </Button>
      </DialogFooter>
    </>
  );
}
