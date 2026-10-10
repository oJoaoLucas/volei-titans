"use client";

import { GalleryImage } from "@/components/site/GalleryImage";
import { useState, useTransition } from "react";
import { CircleNotch, Eye, EyeSlash, PencilSimple, Star, Trash } from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import {
  deleteGalleryPhotoAction,
  setGalleryFlagAction,
  updateGalleryPhotoAction,
} from "@/app/admin/(protected)/site/actions";
import { GALLERY_TAGS, type GalleryPhoto, type GalleryTag } from "@/lib/types";
import { GALLERY_TAG_LABELS } from "./labels";

type Photo = GalleryPhoto & { url: string };

/** Fotos da galeria no painel: mostrar/esconder no site, destaque na página inicial, editar e excluir. */
export function GalleryAdminGrid({ photos }: { photos: Photo[] }) {
  const [editing, setEditing] = useState<Photo | null>(null);
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [visibility, setVisibility] = useState("todas");
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const filtered = photos.filter((photo) =>
    normalize(photo.caption ?? "").includes(normalize(query.trim())) &&
    (!tag || photo.tags.some((value) => value === tag)) &&
    (visibility === "todas" || (visibility === "publicadas" && photo.published) ||
      (visibility === "ocultas" && !photo.published) || (visibility === "destaques" && photo.published && photo.featured))
  );
  const featuredCount = photos.filter((p) => p.featured && p.published).length;

  return (
    <>
      <p className="text-sm text-muted-foreground">
        A página inicial mostra até 6 destaques ({featuredCount} marcados agora). Com menos de 3, ela usa as fotos fixas do Instagram.
      </p>
      <div className="grid gap-3 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="gallery_search">Buscar pela legenda</Label>
          <Input id="gallery_search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ex.: comemoração" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="gallery_tag">Etiqueta</Label>
          <select id="gallery_tag" value={tag} onChange={(e) => setTag(e.target.value)} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm">
            <option value="">Todas as etiquetas</option>
            {GALLERY_TAGS.map((value) => <option key={value} value={value}>{GALLERY_TAG_LABELS[value]}</option>)}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="gallery_visibility">Exibição</Label>
          <select id="gallery_visibility" value={visibility} onChange={(e) => setVisibility(e.target.value)} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm">
            <option value="todas">Todas as fotos</option>
            <option value="publicadas">Publicadas</option>
            <option value="ocultas">Ocultas</option>
            <option value="destaques">Destaques da página inicial</option>
          </select>
        </div>
      </div>
      <p role="status" className="text-sm text-muted-foreground">{filtered.length} de {photos.length} fotos</p>
      {filtered.length === 0 && (
        <div className="rounded-card border border-dashed border-border p-6">
          <p>Nenhuma foto encontrada com esses filtros.</p>
          <Button type="button" variant="outline" className="mt-3" onClick={() => { setQuery(""); setTag(""); setVisibility("todas"); }}>Limpar filtros</Button>
        </div>
      )}
      <ul className="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {filtered.map((p) => (
          <PhotoCard key={p.id} photo={p} onEdit={() => setEditing(p)} />
        ))}
      </ul>
      {editing && <EditPhotoDialog photo={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function PhotoCard({ photo, onEdit }: { photo: Photo; onEdit: () => void }) {
  const [isPending, startTransition] = useTransition();

  function toggle(flag: "published" | "featured") {
    startTransition(async () => {
      const result = await setGalleryFlagAction(photo.id, flag, !photo[flag]);
      if (!result.ok) toast.error(result.error ?? "Não deu pra salvar.");
    });
  }

  return (
    <li className={cn("flex min-w-0 flex-col overflow-hidden rounded-card border border-border bg-card", !photo.published && "opacity-60")}>
      <div className="relative aspect-square bg-muted">
        <GalleryImage src={photo.url} alt={photo.caption ?? "Foto da galeria"} fill sizes="(min-width: 80rem) 22vw, (min-width: 48rem) 30vw, (min-width: 460px) 50vw, 100vw" className="object-cover" />
        {photo.featured && photo.published && (
          <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-gold-foreground">
            <Star weight="fill" className="size-3" /> Destaque
          </span>
        )}
        {isPending && (
          <span className="absolute inset-0 grid place-items-center bg-background/50">
            <CircleNotch className="size-6 animate-spin" />
          </span>
        )}
      </div>
      <div className="flex flex-col gap-2 p-3">
        <p className="truncate text-sm">
          {photo.caption ?? <span className="text-muted-foreground">Sem legenda</span>}
        </p>
        <div className="flex flex-wrap gap-1">
          {photo.tags.length === 0 ? (
            <span className="text-xs text-muted-foreground">Sem etiqueta</span>
          ) : (
            photo.tags.map((t) => (
              <span key={t} className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                {GALLERY_TAG_LABELS[t]}
              </span>
            ))
          )}
        </div>
        <div className="mt-1 flex items-center gap-1">
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={() => toggle("published")}
            disabled={isPending}
            aria-label={photo.published ? "Esconder do site" : "Mostrar no site"}
            title={photo.published ? "Esconder do site" : "Mostrar no site"}
          >
            {photo.published ? <Eye className="size-5" /> : <EyeSlash className="size-5" />}
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={() => toggle("featured")}
            disabled={isPending || !photo.published}
            aria-pressed={photo.featured}
            aria-label={photo.featured ? "Tirar dos destaques" : "Destacar na página inicial"}
            title={photo.featured ? "Tirar dos destaques" : "Destacar na página inicial"}
          >
            <Star weight={photo.featured ? "fill" : "regular"} className={cn("size-5", photo.featured && "text-gold-text")} />
          </Button>
          <Button type="button" size="icon-sm" variant="ghost" onClick={onEdit} aria-label="Editar legenda, etiquetas e data" title="Editar">
            <PencilSimple className="size-5" />
          </Button>
          <ConfirmButton
            onConfirm={() => deleteGalleryPhotoAction(photo.id)}
            title="Excluir esta foto?"
            description="Ela sai do site e do painel, e o arquivo é apagado. Isso não dá pra desfazer."
            confirmLabel="Excluir foto"
            successMessage="Foto excluída."
            variant="ghost"
            className="ml-auto size-10 rounded-full p-0 text-destructive"
            label="Excluir foto"
          >
            <Trash className="size-5" />
          </ConfirmButton>
        </div>
      </div>
    </li>
  );
}

function EditPhotoDialog({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  const [caption, setCaption] = useState(photo.caption ?? "");
  const [tags, setTags] = useState<GalleryTag[]>(photo.tags);
  const [takenOn, setTakenOn] = useState(photo.taken_on ?? "");
  const [isPending, startTransition] = useTransition();

  function save() {
    startTransition(async () => {
      const result = await updateGalleryPhotoAction(photo.id, { caption, tags, taken_on: takenOn });
      if (result.ok) {
        toast.success("Foto atualizada.");
        onClose();
      } else toast.error(result.error ?? "Não deu pra salvar.");
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar foto</DialogTitle>
          <DialogDescription>A legenda aparece quando alguém amplia a foto na galeria do site.</DialogDescription>
        </DialogHeader>
        <div className="relative aspect-[16/9] overflow-hidden rounded-lg bg-muted">
          <GalleryImage src={photo.url} alt={photo.caption ?? "Foto em edição"} fill sizes="(min-width: 40rem) 480px, 90vw" className="object-contain" />
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="caption">Legenda</Label>
            <Input id="caption" value={caption} maxLength={140} onChange={(e) => setCaption(e.target.value)} placeholder="Ex.: Final contra a MANDIC" />
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold">Etiquetas</legend>
            <div className="flex flex-wrap gap-2">
              {GALLERY_TAGS.map((t) => {
                const on = tags.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setTags((prev) => (on ? prev.filter((x) => x !== t) : [...prev, t]))}
                    className={cn(
                      "min-h-11 rounded-full border px-4 text-sm font-semibold transition-[background-color,color,border-color,transform] active:scale-[0.97]",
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
            <Label htmlFor="edit_taken_on">Data</Label>
            <Input id="edit_taken_on" type="date" value={takenOn} onChange={(e) => setTakenOn(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="button" onClick={save} disabled={isPending}>
            {isPending && <CircleNotch className="size-4 animate-spin" />} Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
