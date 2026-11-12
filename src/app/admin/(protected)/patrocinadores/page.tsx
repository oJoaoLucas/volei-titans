import { todayInSaoPaulo } from "@/lib/utils/format";
import Link from "next/link";
import { Handshake } from "@phosphor-icons/react/dist/ssr";
import { listSponsors } from "@/lib/data/finance";
import { financeFileUrls } from "@/lib/storage/finance";
import { PageHeader } from "@/components/admin/PageHeader";
import { EmptyState } from "@/components/brand/EmptyState";
import { SponsorDialog } from "@/components/admin/financeiro/SponsorDialog";
import { SponsorLogo } from "@/components/admin/financeiro/SponsorLogo";
import { formatCurrency, formatDate } from "@/lib/utils/format";

export default async function PatrocinadoresPage() {
  const sponsors = await listSponsors();
  const logos = await financeFileUrls(sponsors.map((s) => s.logo_path));
  const year = Number(todayInSaoPaulo().slice(0, 4));
  const totalYear = sponsors.reduce((a, s) => a + s.total_year, 0);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Patrocinadores"
        description={sponsors.length === 0 ? "Nenhum cadastrado ainda" : `${sponsors.length} ${sponsors.length === 1 ? "cadastrado" : "cadastrados"}`}
        actions={<SponsorDialog />}
      />

      <dl>
        <div className="rounded-2xl bg-header px-4 py-4 text-header-foreground sm:max-w-sm">
          <dt className="text-sm text-header-foreground/80">Recebido de patrocínio em {year} (R$)</dt>
          <dd className="font-heading text-2xl leading-none sm:text-3xl">{formatCurrency(totalYear)}</dd>
        </div>
      </dl>

      {sponsors.length === 0 ? (
        <EmptyState
          icon={Handshake}
          title="Nenhum patrocinador cadastrado"
          description='Toque em "Novo patrocinador" para cadastrar o primeiro e registrar os pagamentos dele.'
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {sponsors.map((s) => (
            <li key={s.id}>
              <Link
                href={`/admin/patrocinadores/${s.id}`}
                className="flex h-full items-center gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-secondary/40"
              >
                <SponsorLogo name={s.name} url={s.logo_path ? logos.get(s.logo_path) : null} className="size-20" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-base font-bold">{s.name}</span>
                    {!s.active && <span className="rounded-full bg-secondary px-2 py-0.5 text-sm font-semibold text-muted-foreground">inativo</span>}
                  </p>
                  <p className="text-muted-foreground">
                    {formatCurrency(s.total_year)} em {year}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {s.last_paid_on ? `Último pagamento em ${formatDate(s.last_paid_on)}` : "Nenhum pagamento ainda"}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
