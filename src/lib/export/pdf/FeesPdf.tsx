import { Document, Page, View, Text } from "@react-pdf/renderer";
import { styles, PdfHeader, PdfFooter } from "./shared";
import { formatCurrency, formatDate } from "@/lib/utils/format";
import type { MonthlyFee } from "@/lib/types";

const STATUS_LABEL: Record<string, string> = { pago: "Pago", pendente: "Pendente" };
const METHOD_LABEL: Record<string, string> = { pix: "Pix", dinheiro: "Dinheiro", cartao: "Cartão" };

export function FeesPdf({
  fees,
  filterLabel,
  generatedAt,
}: {
  fees: MonthlyFee[];
  filterLabel: string;
  generatedAt: string;
}) {
  const received = fees.filter((f) => f.status === "pago").reduce((s, f) => s + Number(f.amount), 0);
  const pending = fees.filter((f) => f.status === "pendente").reduce((s, f) => s + Number(f.amount), 0);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeader title="Mensalidades" subtitle={filterLabel} />
        <Text style={styles.title}>Mensalidades do mês</Text>
        <Text style={styles.meta}>
          {filterLabel} · Recebido {formatCurrency(received)} · Pendente {formatCurrency(pending)}
        </Text>

        <View style={styles.table}>
          <View style={styles.thRow}>
            <Text style={[styles.td, { flexGrow: 2 }]}>Atleta</Text>
            <Text style={styles.td}>Valor</Text>
            <Text style={styles.td}>Status</Text>
            <Text style={styles.td}>Vencimento</Text>
            <Text style={styles.td}>Pago em</Text>
            <Text style={styles.td}>Forma</Text>
          </View>
          {fees.map((fee) => (
            <View style={styles.tr} key={fee.id}>
              <Text style={[styles.td, { flexGrow: 2 }]}>{fee.athletes?.full_name ?? "—"}</Text>
              <Text style={styles.td}>{formatCurrency(fee.amount)}</Text>
              <Text style={styles.td}>{STATUS_LABEL[fee.status]}</Text>
              <Text style={styles.td}>{formatDate(fee.due_date)}</Text>
              <Text style={styles.td}>{fee.paid_at ? formatDate(fee.paid_at?.slice(0, 10)) : "—"}</Text>
              <Text style={styles.td}>{fee.payment_method ? METHOD_LABEL[fee.payment_method] : "—"}</Text>
            </View>
          ))}
        </View>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
