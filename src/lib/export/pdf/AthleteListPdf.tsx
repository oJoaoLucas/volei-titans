import { Document, Page, View, Text } from "@react-pdf/renderer";
import { styles, PdfHeader, PdfFooter } from "./shared";
import { formatDate, categoryNames } from "@/lib/utils/format";
import type { Athlete } from "@/lib/types";

const STATUS_LABEL: Record<string, string> = {
  pendente: "Pendente",
  ativo: "Ativo",
  inativo: "Inativo",
  recusado: "Recusado",
};

export function AthleteListPdf({
  athletes,
  filterLabel,
  generatedAt,
}: {
  athletes: Athlete[];
  filterLabel: string;
  generatedAt: string;
}) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeader title="Lista de atletas" subtitle={filterLabel} />
        <Text style={styles.title}>Atletas</Text>
        <Text style={styles.meta}>{filterLabel} · {athletes.length} atleta(s)</Text>

        <View style={styles.table}>
          <View style={styles.thRow}>
            <Text style={styles.td}>Nome</Text>
            <Text style={styles.td}>Telefone</Text>
            <Text style={styles.td}>Turmas</Text>
            <Text style={styles.td}>Uniforme</Text>
            <Text style={styles.td}>Status</Text>
            <Text style={styles.td}>Inscrito em</Text>
          </View>
          {athletes.map((a) => (
            <View style={styles.tr} key={a.id}>
              <Text style={styles.td}>{a.full_name}</Text>
              <Text style={styles.td}>{a.phone}</Text>
              <Text style={styles.td}>{categoryNames(a.categories)}</Text>
              <Text style={styles.td}>{a.uniform_size ?? "-"}</Text>
              <Text style={styles.td}>{STATUS_LABEL[a.status]}</Text>
              <Text style={styles.td}>{formatDate(a.created_at)}</Text>
            </View>
          ))}
        </View>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
