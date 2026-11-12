import Link from "next/link";
import { getSession } from "@/lib/auth/session";
import { seesTeam } from "@/lib/auth/roles";
import { cn } from "cn";
import { CaretRight, MagnifyingGlass, Plus, Users } from "@phosphor-icons/react/dist/ssr";
import { countAthletesByStatus, listAthletes, type AthleteSort } from "@/lib/data/athletes";
import { listCategories } from "@/lib/data/categories";
import { getAthletePhotoUrls } from "@/lib/storage/photos";
import { Button } from "@/components/ui/button";
import { AthleteFilterBar } from "@/components/admin/AthleteFilterBar";
import { DownloadMenu } from "@/components/admin/DownloadMenu";
import { PageHeader } from "@/components/admin/PageHeader";
import { AthleteAvatar } from "@/components/brand/AthleteAvatar";
import { AthleteStatusBadge } from "@/components/brand/StatusBadge";
import { EmptyState } from "@/components/brand/EmptyState";
import { calculateAge, formatDate } from "@/lib/utils/format";
import type { AthleteStatus } from "@/lib/types";

const TABS: { value: AthleteStatus; label: string }[] = [
  { value: "ativo", label: "Ativos" },
  { value: "pendente", label: "Pendentes" },
  { value: "inativo", label: "Inativos" },
];

const SORTS: AthleteSort[] = ["nome", "recentes", "idade"];

export default async function AtletasPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const team = seesTeam((await getSession())?.role ?? "comissao");
  const params = await searchParams;
  const status: AthleteStatus = TABS.some((t) => t.value === params.status) ? (params.status as AthleteStatus) : "ativo";
  const categoryId = typeof params.categoria === "string" && params.categoria ? params.categoria : undefined;
  const search = typeof params.q === "string" && params.q.trim() ? params.q.trim() : undefined;
  const sort = SORTS.includes(params.ordem as AthleteSort) ? (params.ordem as AthleteSort) : "nome";

  const [athletes, categories, counts] = await Promise.all([
    listAthletes({ status, categoryId, search, sort }),
    listCategories(),
    countAthletesByStatus(),
  ]);
  const photoUrls = await getAthletePhotoUrls(athletes.map((a) => a.photo_path));

  const hasFilters = Boolean(search || categoryId);
  const categoryName = categories.find((c) => c.id === categoryId)?.name;

  // o que está na tela vira o endereço: ao voltar da ficha, busca, turma e ordem continuam
  const listParams = new URLSearchParams({ status });
  if (categoryId) listParams.set("categoria", categoryId);
  if (search) listParams.set("q", search);
  if (sort !== "nome") listParams.set("ordem", sort);
  const listHref = `/admin/atletas?${listParams.toString()}`;
  const fichaHref = (id: string) => `/admin/atletas/${id}?voltar=${encodeURIComponent(listHref)}`;

  const tabHref = (value: string) => {
    const p = new URLSearchParams(listParams);
    p.set("status", value);
    return `/admin/atletas?${p.toString()}`;
  };

  // a exportação segue exatamente os filtros da tela
  const exportParams = new URLSearchParams({ status });
  if (categoryId) exportParams.set("categoria", categoryId);
  if (search) exportParams.set("q", search);
  const exportHref = `/admin/exportar/atletas?${exportParams.toString()}`;

  const total = counts.ativo + counts.pendente + counts.inativo;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Atletas"
        description={`${counts.ativo} ativos no time`}
        actions={
          team ? (
            <Button asChild variant="gold">
              <Link href="/admin/atletas/novo">
                <Plus className="size-5" weight="bold" /> Novo atleta
              </Link>
            </Button>
          ) : undefined
        }
      />

      <div className="flex gap-1 rounded-full bg-secondary p-1.5 md:w-fit" role="tablist" aria-label="Situação do atleta">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={tabHref(tab.value)}
            role="tab"
            aria-selected={status === tab.value}
            className={cn(
              "relative flex min-h-10 min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-2 text-base font-semibold transition-[background-color,color] duration-150 md:flex-none md:px-5",
              status === tab.value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
            <span
              className={cn(
                // no celular o número fica no cantinho da aba para o nome caber inteiro
                "absolute -top-1.5 right-0 min-w-5 rounded-full px-1 text-center text-xs font-bold shadow-sm md:static md:min-w-6 md:px-1.5 md:text-sm md:shadow-none",
                status === tab.value ? "bg-gold text-gold-foreground md:bg-white/20 md:text-inherit" : "bg-background md:bg-background",
                tab.value === "pendente" && counts.pendente > 0 && status !== "pendente" && "bg-gold text-gold-foreground md:bg-gold"
              )}
            >
              {counts[tab.value]}
            </span>
          </Link>
        ))}
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-start">
        <div className="min-w-0 flex-1">
          <AthleteFilterBar categories={categories} />
        </div>
        <DownloadMenu baseHref={exportHref} />
      </div>

      {athletes.length === 0 ? (
        hasFilters ? (
          <EmptyState
            icon={MagnifyingGlass}
            title="Nenhum resultado"
            description={`Ninguém ${TABS.find((t) => t.value === status)?.label.toLowerCase()} encontrado${search ? ` para "${search}"` : ""}${categoryName ? ` na turma ${categoryName}` : ""}.`}
            action={
              <Button asChild variant="outline" size="sm">
                <Link href={`/admin/atletas?status=${status}`}>Limpar filtros</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Users}
            title={total === 0 ? "Nenhum atleta cadastrado" : `Ninguém em "${TABS.find((t) => t.value === status)?.label}"`}
            description={
              total === 0
                ? 'Toque em "Novo atleta" ou compartilhe o link de inscrição.'
                : "Troque de aba para ver os outros atletas."
            }
          />
        )
      ) : (
        <>
          <p className="text-sm font-semibold text-muted-foreground" aria-live="polite">
            {athletes.length} {athletes.length === 1 ? "atleta" : "atletas"}
            {hasFilters && " com esses filtros"}
          </p>

          {/* computador: tabela para comparar */}
          <div className="-mt-2 hidden overflow-x-auto rounded-2xl border border-border bg-card md:block">
            <table className="w-full text-left">
              <thead className="bg-secondary text-sm text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Atleta</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Turmas</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Idade</th>
                  <th scope="col" className="hidden px-4 py-3 font-semibold xl:table-cell">Cadastro</th>
                  <th scope="col" className="w-10 px-4 py-3"><span className="sr-only">Abrir</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {athletes.map((athlete, i) => (
                  <tr key={athlete.id} className="transition-colors duration-150 hover:bg-secondary/60">
                    <td className="max-w-0 min-w-56 px-4 py-2.5">
                      <Link href={fichaHref(athlete.id)} className="flex items-center gap-3 font-bold outline-none focus-visible:underline">
                        <AthleteAvatar name={athlete.full_name} photoUrl={photoUrls[i]} className="size-11" />
                        <span className="min-w-0">
                          <span className="block truncate">{athlete.full_name}</span>
                          {status !== "ativo" && <AthleteStatusBadge status={athlete.status} />}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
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
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{calculateAge(athlete.birth_date)} anos</td>
                    <td className="hidden px-4 py-2.5 whitespace-nowrap text-muted-foreground xl:table-cell">{formatDate(athlete.created_at)}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      <Link href={fichaHref(athlete.id)} tabIndex={-1} aria-hidden="true">
                        <CaretRight className="size-5" weight="bold" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* celular: cartões compactos */}
          <ul className="-mt-2 flex flex-col gap-2 md:hidden">
            {athletes.map((athlete, i) => (
              <li key={athlete.id}>
                <Link
                  href={fichaHref(athlete.id)}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-[transform,background-color] duration-150 active:scale-[0.98]"
                >
                  <AthleteAvatar name={athlete.full_name} photoUrl={photoUrls[i]} className="size-10" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base leading-tight font-bold">{athlete.full_name}</p>
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">
                      {calculateAge(athlete.birth_date)} anos
                      {" · "}
                      {athlete.categories.length === 0 ? "Sem turma" : athlete.categories.map((c) => c.name).join(", ")}
                    </p>
                  </div>
                  {status !== "ativo" && <AthleteStatusBadge status={athlete.status} />}
                  <CaretRight className="size-5 shrink-0 text-muted-foreground" weight="bold" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
