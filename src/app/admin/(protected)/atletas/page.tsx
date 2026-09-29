import Link from "next/link";
import { cn } from "cn";
import { Plus, Users } from "@phosphor-icons/react/dist/ssr";
import { listAthletes } from "@/lib/data/athletes";
import { listCategories } from "@/lib/data/categories";
import { getAthletePhotoUrl } from "@/lib/storage/photos";
import { Button } from "@/components/ui/button";
import { AthleteFilterBar } from "@/components/admin/AthleteFilterBar";
import { DownloadMenu } from "@/components/admin/DownloadMenu";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { AthleteStatusBadge } from "@/components/brand/StatusBadge";
import { EmptyState } from "@/components/brand/EmptyState";
import type { AthleteStatus } from "@/lib/types";

const TABS: { value: AthleteStatus; label: string }[] = [
  { value: "ativo", label: "Ativos" },
  { value: "pendente", label: "Pendentes" },
  { value: "inativo", label: "Inativos" },
  { value: "recusado", label: "Recusados" },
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
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-5xl">Atletas</h1>
        <Button asChild variant="gold">
          <Link href="/admin/atletas/novo">
            <Plus className="size-5" weight="bold" /> Novo atleta
          </Link>
        </Button>
      </div>

      <div className="flex gap-1 rounded-full bg-secondary p-1.5 md:w-fit" role="tablist">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={buildTabHref(tab.value)}
            role="tab"
            aria-selected={status === tab.value}
            className={cn(
              "flex min-h-11 flex-1 items-center justify-center rounded-full px-5 text-base font-semibold transition-colors md:flex-none",
              status === tab.value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex-1">
          <AthleteFilterBar categories={categories} />
        </div>
        <DownloadMenu baseHref={exportHref} />
      </div>

      {athletes.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Ninguém por aqui"
          description='Toque em "Novo atleta" ou compartilhe o link de inscrição.'
        />
      ) : (
        <>
          <p className="text-sm font-semibold text-muted-foreground">{athletes.length} atleta(s)</p>
          <ul className="-mt-2 divide-y divide-border">
            {athletes.map((athlete, i) => (
              <li key={athlete.id}>
                <Link
                  href={`/admin/atletas/${athlete.id}`}
                  className="flex items-center gap-4 py-3.5 transition-colors hover:bg-secondary/60 md:-mx-3 md:rounded-2xl md:px-3"
                >
                  <AthleteAvatar name={athlete.full_name} photoUrl={photoUrls[i]} className="size-14" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg leading-tight font-bold">{athlete.full_name}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {athlete.categories.length === 0 ? (
                        <span className="text-sm text-muted-foreground">Sem turma</span>
                      ) : (
                        athlete.categories.map((c) => (
                          <span key={c.id} className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                            {c.name}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                  {status !== "ativo" && <AthleteStatusBadge status={athlete.status} />}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
