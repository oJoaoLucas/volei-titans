import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";
import { styles, PdfHeader, PdfFooter, PdfTable, SectionTitle, C } from "./shared";
import { formatCurrency, formatDate } from "@/lib/utils/format";
import { methodLabel } from "@/lib/finance-labels";
import type { numberedCashBook } from "@/app/admin/(protected)/prestacao-contas/ledger";

type Book = Awaited<ReturnType<typeof numberedCashBook>>;

// Mesmos rótulos de KIND_LABEL em ledger.ts (copiados para este arquivo não puxar código de servidor).
const KIND_LABEL: Record<string, string> = { mensalidade: "Mensalidade", patrocinio: "Patrocínio", entrada: "Outra entrada", gasto: "Gasto" };

const s = StyleSheet.create({
  boxes: { flexDirection: "row", gap: 6, marginBottom: 4 },
  box: { flexGrow: 1, flexBasis: 0, borderWidth: 0.8, borderColor: C.line, borderRadius: 4, paddingVertical: 6, paddingHorizontal: 8 },
  boxFinal: { backgroundColor: C.navy, borderColor: C.navy },
  label: { fontSize: 7.5, color: C.muted, marginBottom: 2 },
  value: { fontSize: 12, fontFamily: "Helvetica-Bold" },
  warn: { borderWidth: 0.8, borderColor: C.amber, backgroundColor: C.amberBg, borderRadius: 4, padding: 8, marginBottom: 6 },
  warnText: { fontSize: 8.5, color: C.amber, fontFamily: "Helvetica-Bold" },
  note: { fontSize: 7.5, color: C.muted, marginTop: 4 },
  signs: { flexDirection: "row", justifyContent: "space-around", marginTop: 50 },
  signBox: { width: 260, borderTopWidth: 0.8, borderTopColor: C.text, paddingTop: 4, alignItems: "center" },
  signRole: { fontSize: 9, fontFamily: "Helvetica-Bold" },
  signName: { fontSize: 8, color: C.muted, marginTop: 1 },
});

function Box({ label, value, color, final }: { label: string; value: number; color?: string; final?: boolean }) {
  return (
    <View style={[s.box, final ? s.boxFinal : {}]}>
      <Text style={[s.label, final ? { color: "#D9DEEE" } : {}]}>{label}</Text>
      <Text style={[s.value, { color: final ? C.gold : color ?? C.text }]}>{formatCurrency(value)}</Text>
    </View>
  );
}

export function PrestacaoPdf({
  book,
  monthLabel,
  today,
  generatedAt,
}: {
  book: Book;
  /** Ex.: "Novembro de 2026". */
  monthLabel: string;
  /** Hoje em AAAA-MM-DD (São Paulo), para marcar mensalidades atrasadas. */
  today: string;
  generatedAt: string;
}) {
  const totalIn = book.entries.filter((e) => e.amount >= 0).reduce((a, e) => a + e.amount, 0);
  const totalOut = book.entries.filter((e) => e.amount < 0).reduce((a, e) => a - e.amount, 0);
  const noReceipt = book.entries.filter((e) => !e.receipt_path);
  const fees = book.feesOfMonth;
  const paidFees = fees.filter((f) => f.status === "pago");
  const feesTotal = fees.reduce((a, f) => a + f.amount, 0);
  const feesPaidTotal = paidFees.reduce((a, f) => a + f.amount, 0);
  const catTotal = book.byCategory.reduce((a, c) => a + c.total, 0);
  const isLate = (f: (typeof fees)[number]) => f.status !== "pago" && f.due_date.slice(0, 10) < today;

  return (
    <Document title={`Prestação de contas ${monthLabel}`} author="Titans Araras">
      <Page size="A4" orientation="landscape" style={styles.page}>
        <PdfHeader title="Prestação de contas" subtitle={monthLabel} />
        <Text style={styles.title}>Prestação de contas · {monthLabel}</Text>
        <Text style={styles.meta}>Regime de caixa: o dinheiro conta na data em que entrou ou saiu. O saldo vale desde o começo do sistema.</Text>

        <View style={s.boxes} wrap={false}>
          <Box label="Saldo anterior" value={book.opening} />
          <Box label="+ Mensalidades" value={book.inFees} color={C.green} />
          <Box label="+ Patrocínios" value={book.inSponsors} color={C.green} />
          <Box label="+ Outras entradas" value={book.inOther} color={C.green} />
          <Box label="- Gastos" value={book.out} color={C.red} />
          <Box label="= Saldo final" value={book.closing} final />
        </View>

        <SectionTitle>Livro caixa</SectionTitle>
        <PdfTable
          rows={book.entries}
          rowKey={(e) => String(e.n)}
          emptyText="Nenhuma entrada ou saída neste mês."
          columns={[
            { header: "Nº", flex: 0.5, align: "center", cell: (e) => (e.receipt_path ? String(e.n) : { text: `${e.n}*`, color: C.amber, bold: true }) },
            { header: "Data", flex: 1, align: "center", cell: (e) => formatDate(e.date.slice(0, 10)) },
            { header: "Tipo", flex: 1.2, cell: (e) => KIND_LABEL[e.kind] ?? e.kind },
            { header: "Quem", flex: 2, cell: (e) => e.who },
            { header: "Detalhe", flex: 3, cell: (e) => e.detail },
            { header: "Forma", flex: 1.1, cell: (e) => methodLabel(e.method) },
            { header: "Entrada", flex: 1.3, align: "right", cell: (e) => (e.amount >= 0 ? { text: formatCurrency(e.amount), color: C.green, bold: true } : "") },
            { header: "Saída", flex: 1.3, align: "right", cell: (e) => (e.amount < 0 ? { text: formatCurrency(-e.amount), color: C.red, bold: true } : "") },
            { header: "Saldo", flex: 1.4, align: "right", cell: (e) => ({ text: formatCurrency(e.balance), color: e.balance < 0 ? C.red : C.text }) },
          ]}
          totals={[
            "",
            "",
            "",
            "",
            `Total do mês (${book.entries.length} lançamentos)`,
            "",
            { text: formatCurrency(totalIn), color: C.green },
            { text: formatCurrency(totalOut), color: C.red },
            { text: formatCurrency(book.closing), color: book.closing < 0 ? C.red : C.navy },
          ]}
        />
        {noReceipt.length > 0 && <Text style={s.note}>* Lançamento sem comprovante anexado.</Text>}

        <SectionTitle>Mensalidades do mês</SectionTitle>
        <PdfTable
          rows={fees}
          rowKey={(_, i) => String(i)}
          emptyText="Nenhuma mensalidade lançada para este mês."
          columns={[
            { header: "Atleta", flex: 3, cell: (f) => f.name },
            { header: "Valor", flex: 1.2, align: "right", cell: (f) => formatCurrency(f.amount) },
            {
              header: "Situação",
              flex: 1.2,
              align: "center",
              cell: (f) =>
                f.status === "pago"
                  ? { text: "Pago", color: C.green, bold: true }
                  : isLate(f)
                    ? { text: "Atrasado", color: C.red, bold: true }
                    : { text: "Pendente", color: C.amber, bold: true },
            },
            { header: "Vencimento", flex: 1.2, align: "center", cell: (f) => formatDate(f.due_date.slice(0, 10)) },
            { header: "Pago em", flex: 1.2, align: "center", cell: (f) => (f.paid_at ? formatDate(f.paid_at.slice(0, 10)) : "-") },
            { header: "Forma", flex: 1.4, cell: (f) => (f.status === "pago" ? methodLabel(f.method) : "-") },
          ]}
          totals={[`${paidFees.length} de ${fees.length} pagaram`, formatCurrency(feesTotal), { text: `Recebido ${formatCurrency(feesPaidTotal)}`, color: C.green }, "", "", ""]}
        />

        <SectionTitle>Gastos por categoria</SectionTitle>
        <PdfTable
          rows={book.byCategory}
          rowKey={(c) => c.key}
          emptyText="Nenhum gasto neste mês."
          columns={[
            { header: "Categoria", flex: 4, cell: (c) => c.label },
            { header: "Total", flex: 1.5, align: "right", cell: (c) => formatCurrency(c.total) },
            { header: "% dos gastos", flex: 1.2, align: "right", cell: (c) => (catTotal > 0 ? `${Math.round((c.total / catTotal) * 100)}%` : "-") },
          ]}
          totals={["Total de gastos", { text: formatCurrency(catTotal), color: C.red }, "100%"]}
        />

        {noReceipt.length > 0 && (
          <>
            <SectionTitle>Lançamentos sem comprovante</SectionTitle>
            <View style={s.warn} wrap={false}>
              <Text style={s.warnText}>
                {noReceipt.length} {noReceipt.length === 1 ? "lançamento sem comprovante" : "lançamentos sem comprovante"}. Anexe antes de entregar a prestação.
              </Text>
            </View>
            <PdfTable
              rows={noReceipt}
              rowKey={(e) => String(e.n)}
              columns={[
                { header: "Nº", flex: 0.5, align: "center", cell: (e) => String(e.n) },
                { header: "Data", flex: 1, align: "center", cell: (e) => formatDate(e.date.slice(0, 10)) },
                { header: "Tipo", flex: 1.2, cell: (e) => KIND_LABEL[e.kind] ?? e.kind },
                { header: "Quem", flex: 2, cell: (e) => e.who },
                { header: "Detalhe", flex: 3, cell: (e) => e.detail },
                { header: "Valor", flex: 1.4, align: "right", cell: (e) => ({ text: `${e.amount < 0 ? "- " : ""}${formatCurrency(Math.abs(e.amount))}`, color: e.amount < 0 ? C.red : C.green, bold: true }) },
              ]}
            />
          </>
        )}

        <SectionTitle>Conferência e aprovação</SectionTitle>
        <Text style={{ fontSize: 8.5, color: C.muted }}>Declaramos ter conferido os lançamentos acima e os comprovantes anexados.</Text>
        <View style={s.signs} wrap={false} minPresenceAhead={90}>
          <View style={s.signBox}>
            <Text style={s.signRole}>Tesoureiro(a)</Text>
            <Text style={s.signName}>Nome e assinatura</Text>
          </View>
          <View style={s.signBox}>
            <Text style={s.signRole}>Presidente</Text>
            <Text style={s.signName}>Nome e assinatura</Text>
          </View>
        </View>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
