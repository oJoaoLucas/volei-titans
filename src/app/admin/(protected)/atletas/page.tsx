import Link from "next/link";
import { cn } from "cn";
import { Plus, Users } from "lucide-react";
import { listAthletes } from "@/lib/data/athletes";
import { listCategories } from "@/lib/data/categories";
import { getAthletePhotoUrl } from "@/lib/storage/photos";
import { Button } from "@/components/ui/button";
import { AthleteFilterBar } from "@/components/admin/AthleteFilterBar";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { AthleteStatusBadge } from "@/components/brand/StatusBadge";
import { EmptyState } from "@/components/brand/EmptyState";
import { DownloadMenu } from "@/components/admin/DownloadMenu";
import { maskCpf, categoryNames } from "@/lib/utils/format";
import type { AthleteStatus } from "@/lib/types";

const TABS: { value: AthleteStatus; label: string }[] = [
  { value: "pendente", label: "Pendentes" },
  { value: "ativo", label: "Ativos" },
  { value: "inativo", label: "Inativos" },
];

export default async function AtletasPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const status = (typeof params.status === "string" ? params.status : "ativo") as AthleteStatus;
  const categoryId = typeof params.categoria === "string" ? params.categoria : undefined;
  const search = typeof params.q === "string" ? params.q : undefined;

  const [athletes, categories] = await Promise.all([
    listAthletes({ status, categoryId, search }),
    listCategories(),
  ]);

  const photoUrls = await Promise.all(athletes.map((a) => getAthletePhotoUrl(a.photo_path)));

  const buildTabHref = (value: string) => {
    const p = new URLSearchParams();
    p.set("status", value);
    if (categoryId) p.set("categoria", categoryId);
    if (search) p.set("q", search);
    return `/admin/atletas?${p.toString()}`;
  };

  const exportParams = new URLSearchParams();
  exportParams.set("status", status);
  if (categoryId) exportParams.set("categoria", categoryId);
  const exportHref = `/admin/exportar/atletas?${exportParams.toString()}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl">Atletas</h1>
        <Button asChild size="sm">
          <Link href="/admin/atletas/novo">
            <Plus className="size-4" /> Novo
          </Link>
        </Button>
      </div>

      <div className="flex gap-1 rounded-pill bg-muted p-1">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={buildTabHref(tab.value)}
            className={cn(
              "flex-1 rounded-pill py-2 text-center text-base font-bold transition-colors",
              status === tab.value
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground"
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <AthleteFilterBar categories={categories} />
      <DownloadMenu baseHref={exportHref} />

      {athletes.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum atleta ainda"
          description='Toque em "Novo" para cadastrar o primeiro atleta.'
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {athletes.map((athlete, i) => (
            <li key={athlete.id}>
              <Link
                href={`/admin/atletas/${athlete.id}`}
                className="flex items-center gap-3 rounded-card border border-border bg-card px-3 py-3"
              >
                <AthleteAvatar name={athlete.full_name} photoUrl={photoUrls[i]} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-bold">{athlete.full_name}</p>
                  <p className="truncate text-muted-foreground">
                    {categoryNames(athlete.categories)} · {maskCpf(athlete.cpf)}
                  </p>
                </div>
                <AthleteStatusBadge status={athlete.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
