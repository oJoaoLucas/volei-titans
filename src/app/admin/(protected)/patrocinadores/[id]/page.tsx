import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Paperclip, Phone } from "@phosphor-icons/react/dist/ssr";
import { getSponsor, methodLabel } from "@/lib/data/finance";
import { financeFileHref, financeFileUrls } from "@/lib/storage/finance";
import { PageHeader } from "@/components/admin/PageHeader";
import { SponsorDialog } from "@/components/admin/financeiro/SponsorDialog";
import { SponsorLogo } from "@/components/admin/financeiro/SponsorLogo";
import { SponsorPaymentDialog } from "@/components/admin/financeiro/SponsorPaymentDialog";
import { DeletePaymentButton, DeleteSponsorButton } from "@/components/admin/financeiro/SponsorDeleteButtons";
import { formatCurrency, formatDate } from "@/lib/utils/format";

export default async function PatrocinadorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // id que não é UUID (link digitado errado) cairia em erro do banco; trata como não encontrado
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sponsor = await getSponsor(id);
  if (!sponsor) notFound();

  const logos = await financeFileUrls([sponsor.logo_path]);
  const logoUrl = sponsor.logo_path ? logos.get(sponsor.logo_path) ?? null : null;
  const total = sponsor.payments.reduce((a, p) => a + p.amount, 0);

  return (
    <div className="flex flex-col gap-5">
      <Link href="/admin/patrocinadores" className="inline-flex h-10 w-fit items-center gap-2 font-semibold text-primary">
        <ArrowLeft className="size-5" /> Patrocinadores
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <SponsorLogo name={sponsor.name} url={logoUrl} className="size-32" />
        <div className="min-w-0 flex-1">
          <PageHeader title={sponsor.name} description={sponsor.active ? "Patrocinador ativo" : "Patrocinador inativo"} />
          <div className="mt-3 flex flex-wrap gap-2">
            <SponsorDialog sponsor={sponsor} logoUrl={logoUrl} />
            <DeleteSponsorButton id={sponsor.id} name={sponsor.name} paymentCount={sponsor.payments.length} active={sponsor.active} />
          </div>
        </div>
      </div>

      {(sponsor.contact_name || sponsor.contact_phone || sponsor.notes) && (
        <div className="flex flex-col gap-1 rounded-2xl border border-border bg-card px-4 py-3">
          {sponsor.contact_name && <p>Contato: <span className="font-semibold">{sponsor.contact_name}</span></p>}
          {sponsor.contact_phone && (
            <p className="flex items-center gap-2">
              <Phone className="size-4" />
              <a href={`tel:${sponsor.contact_phone.replace(/[^\d+]/g, "")}`} className="font-semibold text-primary underline">
                {sponsor.contact_phone}
              </a>
            </p>
          )}
          {sponsor.notes && <p className="whitespace-pre-line text-muted-foreground">{sponsor.notes}</p>}
        </div>
      )}

      <div className="rounded-2xl bg-header px-4 py-4 text-header-foreground sm:max-w-sm">
        <p className="text-sm text-header-foreground/80">Total recebido (R$)</p>
        <p className="font-heading text-2xl leading-none sm:text-3xl">{formatCurrency(total)}</p>
        <p className="mt-1 text-sm text-header-foreground/70">
          {sponsor.payments.length} {sponsor.payments.length === 1 ? "pagamento" : "pagamentos"}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl">Pagamentos</h2>
        <SponsorPaymentDialog sponsorId={sponsor.id} />
      </div>

      {sponsor.payments.length === 0 ? (
        <p className="py-6 text-center text-muted-foreground">Nenhum pagamento registrado ainda.</p>
      ) : (
        <ul className="divide-y divide-border">
          {sponsor.payments.map((p) => {
            const href = financeFileHref(p.receipt_path);
            return (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-base font-bold">
                    {formatCurrency(p.amount)}
                    <span className="text-base font-normal text-muted-foreground">
                      {formatDate(p.paid_on)}, {methodLabel(p.payment_method)}
                    </span>
                  </p>
                  {p.notes && <p className="text-muted-foreground">{p.notes}</p>}
                  {href && (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 text-sm font-semibold text-primary underline">
                      <Paperclip className="size-4" /> Ver comprovante
                    </a>
                  )}
                </div>
                <div className="flex gap-1">
                  <SponsorPaymentDialog sponsorId={sponsor.id} payment={p} receiptHref={href} />
                  <DeletePaymentButton sponsorId={sponsor.id} paymentId={p.id} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
