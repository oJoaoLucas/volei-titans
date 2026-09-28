import { Document, Page, View, Text } from "@react-pdf/renderer";
import { styles, PdfHeader, PdfFooter } from "./shared";
import type { Athlete } from "@/lib/types";
import { categoryNames } from "@/lib/utils/format";

export function BirthdaysPdf({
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
        <PdfHeader title="Aniversariantes" subtitle={filterLabel} />
        <Text style={styles.title}>Aniversariantes do mês</Text>
        <Text style={styles.meta}>{filterLabel} · {athletes.length} atleta(s)</Text>

        <View style={styles.table}>
          <View style={styles.thRow}>
            <Text style={[styles.td, { flexGrow: 2 }]}>Nome</Text>
            <Text style={styles.td}>Data</Text>
            <Text style={styles.td}>Telefone</Text>
            <Text style={styles.td}>Categoria</Text>
          </View>
          {athletes
            .slice()
            .sort((a, b) => a.birth_date.slice(5, 10).localeCompare(b.birth_date.slice(5, 10)))
            .map((a) => (
              <View style={styles.tr} key={a.id}>
                <Text style={[styles.td, { flexGrow: 2 }]}>{a.full_name}</Text>
                <Text style={styles.td}>
                  {a.birth_date.slice(8, 10)}/{a.birth_date.slice(5, 7)}
                </Text>
                <Text style={styles.td}>{a.phone}</Text>
                <Text style={styles.td}>{categoryNames(a.categories)}</Text>
              </View>
            ))}
        </View>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
