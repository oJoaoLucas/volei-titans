"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowSquareOut, ArrowUp, CircleNotch, InstagramLogo, Plus, Trash } from "@phosphor-icons/react/dist/ssr";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import {
  addInstagramPostAction,
  moveInstagramPostAction,
  removeInstagramPostAction,
} from "@/app/admin/(protected)/site/actions";
import type { InstagramPost } from "@/lib/types";

/** Links do Instagram guardados no painel: colar o link, ordenar e remover. */
export function InstagramManager({ posts, max }: { posts: InstagramPost[]; max: number }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const full = posts.length >= max;

  function add(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await addInstagramPostAction(url);
      if (result.ok) {
        setUrl("");
        setError(null);
        toast.success("Link salvo no painel.");
      } else setError(result.error ?? "Não deu pra adicionar.");
    });
  }

  function move(id: string, direction: "up" | "down") {
    startTransition(async () => {
      await moveInstagramPostAction(id, direction);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={add} className="flex flex-col gap-2">
        <Label htmlFor="instagram_url">Link do post ou reel</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="instagram_url"
            inputMode="url"
            placeholder="https://www.instagram.com/p/..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby="instagram_hint"
            disabled={full}
          />
          <Button type="submit" disabled={isPending || full || url.trim().length === 0} className="shrink-0">
            {isPending ? <CircleNotch className="size-4 animate-spin" /> : <Plus className="size-4" />} Adicionar
          </Button>
        </div>
        <p id="instagram_hint" className={error ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {error ??
            (full
              ? `Já tem ${max} links salvos, que é o máximo. Remova um para colocar outro.`
              : "No Instagram, toque nos três pontinhos do post, em Copiar link, e cole aqui.")}
        </p>
      </form>

      {posts.length === 0 ? (
        <p className="rounded-card border border-dashed border-border p-6 text-center text-muted-foreground">
          Nenhum link salvo. O Instagram continua acessível pela seção Fale conosco.
        </p>
      ) : (
        <ol className="flex flex-col divide-y divide-border rounded-card border border-border bg-card">
          {posts.map((p, i) => {
            const link = `https://www.instagram.com/${p.kind}/${p.shortcode}/`;
            return (
              <li key={p.id} className="flex items-center gap-3 p-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary font-bold">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <InstagramLogo className="size-4" /> {p.kind === "reel" ? "Reel" : "Post"}
                  </p>
                  <a href={link} target="_blank" rel="noreferrer" className="flex items-center gap-1 truncate text-sm text-primary underline">
                    {p.shortcode} <ArrowSquareOut className="size-3.5 shrink-0" />
                  </a>
                </div>
                <Button type="button" size="icon-sm" variant="ghost" disabled={i === 0 || isPending} onClick={() => move(p.id, "up")} aria-label="Subir na ordem">
                  <ArrowUp className="size-5" />
                </Button>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  disabled={i === posts.length - 1 || isPending}
                  onClick={() => move(p.id, "down")}
                  aria-label="Descer na ordem"
                >
                  <ArrowDown className="size-5" />
                </Button>
                <ConfirmButton
                  onConfirm={() => removeInstagramPostAction(p.id)}
                  title="Remover este link salvo?"
                  description="O post continua no Instagram. Apenas o link salvo no painel será removido."
                  confirmLabel="Remover link"
                  successMessage="Link removido do painel."
                  variant="ghost"
                  className="size-10 rounded-full p-0 text-destructive"
                  label="Remover link"
                >
                  <Trash className="size-5" />
                </ConfirmButton>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
