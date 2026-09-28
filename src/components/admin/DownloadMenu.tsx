import { DownloadSimple, FilePdf, FileText, FileXls } from "@phosphor-icons/react/dist/ssr";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

function withFormat(baseHref: string, format: string) {
  const sep = baseHref.includes("?") ? "&" : "?";
  return `${baseHref}${sep}format=${format}`;
}

/** Botão "Baixar" com as 3 opções grandes (CSV, Excel, PDF) — usado em cada tela exportável. */
export function DownloadMenu({ baseHref, label = "Baixar" }: { baseHref: string; label?: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          <DownloadSimple className="size-4" /> {label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem asChild>
          <a href={withFormat(baseHref, "csv")} className="flex items-center gap-2">
            <FileText className="size-4" /> CSV
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={withFormat(baseHref, "xlsx")} className="flex items-center gap-2">
            <FileXls className="size-4" /> Excel
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={withFormat(baseHref, "pdf")} className="flex items-center gap-2">
            <FilePdf className="size-4" /> PDF
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
