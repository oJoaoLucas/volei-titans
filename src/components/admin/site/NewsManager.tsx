"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowSquareOut, CircleNotch, Eye, EyeSlash, Newspaper, PencilSimple, Trash } from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { EmptyState } from "@/components/brand/EmptyState";
import { deleteNewsAction, setNewsPublishedAction } from "@/app/admin/(protected)/site/novidades/actions";
import { formatDate } from "@/lib/utils/format";
import { NewsDialog, type GalleryChoice, type NewsRow } from "./NewsDialog";

/** Lista das notícias, da mais nova para a mais antiga, com as ações de cada uma. */
export function NewsManager({ news, photos }: { news: NewsRow[]; photos: GalleryChoice[] }) {
  const [editing, setEditing] = useState<NewsRow | null>(null);
  const sorted = [...news].sort((a, b) => b.news_date.localeCompare(a.news_date) || b.created_at.localeCompare(a.created_at));

  if (sorted.length === 0) {
    return (
      <EmptyState
        icon={Newspaper}
        title="Nenhuma notícia ainda"
        description="Use o botão Nova notícia para contar um jogo, um evento ou uma turma nova."
      />
    );
  }

  return (
    <>
      <ul className="flex flex-col divide-y divide-border">
        {sorted.map((item) => (
          <NewsRowItem key={item.id} item={item} onEdit={() => setEditing(item)} />
        ))}
      </ul>
      <NewsDialog photos={photos} news={editing} open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} />
    </>
  );
}

function NewsRowItem({ item, onEdit }: { item: NewsRow; onEdit: () => void }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function toggle() {
    startTransition(async () => {
      const result = await setNewsPublishedAction(item.id, !item.published);
      if (!result.ok) return void toast.error(result.error ?? "Não deu pra salvar.");
      toast.success(item.published ? "Notícia escondida do site." : "Notícia no site.");
      router.refresh();
    });
  }

  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-primary text-primary-foreground">
          {item.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element -- miniatura da capa
            <img src={item.cover_url} alt="" loading="lazy" className="size-full object-cover" />
          ) : (
            <span className="grid size-full place-items-center">
              <Newspaper className="size-7" weight="duotone" aria-hidden="true" />
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <p className={cn("line-clamp-2 font-bold", !item.published && "text-muted-foreground")}>{item.title}</p>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{formatDate(item.news_date)}</span>
            {!item.published && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">Rascunho</span>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1 sm:shrink-0">
        {item.published && (
          <Button variant="ghost" asChild>
            <a href={`/novidades/${item.slug}`} target="_blank" rel="noreferrer">
              <ArrowSquareOut className="size-4" /> Abrir
            </a>
          </Button>
        )}
        <Button type="button" size="icon" variant="ghost" onClick={toggle} disabled={isPending} aria-label={item.published ? "Esconder do site" : "Mostrar no site"} title={item.published ? "Esconder do site" : "Mostrar no site"}>
          {isPending ? <CircleNotch className="size-5 animate-spin" /> : item.published ? <Eye className="size-5" /> : <EyeSlash className="size-5" />}
        </Button>
        <Button type="button" size="icon" variant="ghost" onClick={onEdit} aria-label="Editar notícia" title="Editar">
          <PencilSimple className="size-5" />
        </Button>
        <ConfirmButton
          onConfirm={async () => {
            await deleteNewsAction(item.id);
            router.refresh();
          }}
          title="Excluir esta notícia? Ela sai do site na hora."
          description="Isso não dá pra desfazer."
          confirmLabel="Excluir notícia"
          successMessage="Notícia excluída."
          variant="ghost"
          className="size-10 rounded-full p-0 text-destructive"
          label="Excluir notícia"
        >
          <Trash className="size-5" />
        </ConfirmButton>
      </div>
    </li>
  );
}
