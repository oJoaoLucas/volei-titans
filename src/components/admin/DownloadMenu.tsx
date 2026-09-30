"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CircleNotch, DownloadSimple, FilePdf, FileText, FileXls } from "@phosphor-icons/react/dist/ssr";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

const FORMATS = [
  { value: "csv", label: "CSV", icon: FileText },
  { value: "xlsx", label: "Excel", icon: FileXls },
  { value: "pdf", label: "PDF", icon: FilePdf },
] as const;

function withFormat(baseHref: string, format: string) {
  const sep = baseHref.includes("?") ? "&" : "?";
  return `${baseHref}${sep}format=${format}`;
}

/**
 * Botão "Baixar" com CSV, Excel e PDF. Baixa em segundo plano para mostrar que está gerando
 * (PDF e Excel podem levar alguns segundos) e avisar se algo der errado.
 */
export function DownloadMenu({ baseHref, label = "Baixar" }: { baseHref: string; label?: string }) {
  const [busy, setBusy] = useState<string | null>(null);

  async function download(format: string) {
    if (busy) return;
    setBusy(format);
    try {
      const response = await fetch(withFormat(baseHref, format));
      if (!response.ok) throw new Error(String(response.status));
      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") ?? "";
      const name = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)?.[1];
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name ? decodeURIComponent(name) : `titans.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Arquivo gerado!");
    } catch {
      toast.error("Não deu pra gerar o arquivo agora. Tente de novo.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" disabled={busy !== null} aria-busy={busy !== null}>
          {busy ? <CircleNotch className="size-4 animate-spin" /> : <DownloadSimple className="size-4" />}
          {busy ? "Gerando..." : label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {FORMATS.map((f) => (
          <DropdownMenuItem key={f.value} onSelect={() => download(f.value)} className="flex items-center gap-2">
            <f.icon className="size-4" /> {f.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
