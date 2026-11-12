import { Document, Page, Text } from "@react-pdf/renderer";
import { styles, PdfHeader, PdfFooter, PdfTable, SummaryBoxes, C } from "./shared";
import { formatCurrency, formatDate, todayInSaoPaulo } from "@/lib/utils/format";
import { methodLabel } from "@/lib/finance-labels";
import type { MonthlyFee } from "@/lib/types";

export function FeesPdf({
  fees,
  filterLabel,
  generatedAt,
  today = todayInSaoPaulo(),
}: {
  fees: MonthlyFee[];
  filterLabel: string;
  generatedAt: string;
  /** Data de hoje (AAAA-MM-DD) para decidir quem está atrasado. Opcional. */
  today?: string;
}) {
  const overdue = (f: MonthlyFee) => f.status === "pendente" && f.due_date.slice(0, 10) < today;
  const sum = (list: MonthlyFee[]) => list.reduce((s, f) => s + Number(f.amount), 0);
  const paid = fees.filter((f) => f.status === "pago");
  const late = fees.filter(overdue);
  const pending = fees.filter((f) => f.status === "pendente" && !overdue(f));
  const sorted = fees.slice().sort((a, b) => (a.athletes?.full_name ?? "").localeCompare(b.athletes?.full_name ?? "", "pt-BR"));

  return (
    <Document title={`Mensalidades ${filterLabel}`} author="Titans Araras">
      <Page size="A4" style={styles.page}>
        <PdfHeader title="Mensalidades" subtitle={filterLabel} />
        <Text style={styles.title}>Mensalidades do mês</Text>
        <Text style={styles.meta}>
          {filterLabel} · {paid.length} de {fees.length} pagaram
        </Text>

        <SummaryBoxes
          items={[
            { label: `Recebido (${paid.length})`, value: formatCurrency(sum(paid)), color: C.green },
            { label: `Pendente (${pending.length})`, value: formatCurrency(sum(pending)), color: C.amber },
            { label: `Atrasado (${late.length})`, value: formatCurrency(sum(late)), color: C.red },
            { label: "Total previsto", value: formatCurrency(sum(fees)) },
          ]}
        />

        <PdfTable
          rows={sorted}
          rowKey={(f) => f.id}
          emptyText="Nenhuma mensalidade neste mês."
          columns={[
            { header: "Atleta", flex: 2.6, cell: (f) => f.athletes?.full_name ?? "-" },
            { header: "Valor", flex: 1.1, align: "right", cell: (f) => formatCurrency(f.amount) },
            {
              header: "Situação",
              flex: 1.1,
              align: "center",
              cell: (f) =>
                f.status === "pago"
                  ? { text: "Pago", color: C.green, bold: true }
                  : overdue(f)
                    ? { text: "Atrasado", color: C.red, bold: true }
                    : { text: "Pendente", color: C.amber, bold: true },
            },
            { header: "Vencimento", flex: 1.2, align: "center", cell: (f) => formatDate(f.due_date.slice(0, 10)) },
            { header: "Pago em", flex: 1.2, align: "center", cell: (f) => (f.paid_at ? formatDate(f.paid_at.slice(0, 10)) : "-") },
            { header: "Forma", flex: 1.2, cell: (f) => (f.payment_method ? methodLabel(f.payment_method) : "-") },
          ]}
          totals={[`Total (${fees.length})`, formatCurrency(sum(fees)), "", "", "", ""]}
        />

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
