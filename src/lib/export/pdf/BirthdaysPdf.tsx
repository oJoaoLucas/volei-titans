import { Document, Page, Text } from "@react-pdf/renderer";
import { styles, PdfHeader, PdfFooter, PdfTable } from "./shared";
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
  const sorted = athletes
    .slice()
    .sort((a, b) => a.birth_date.slice(5, 10).localeCompare(b.birth_date.slice(5, 10)) || a.full_name.localeCompare(b.full_name, "pt-BR"));

  return (
    <Document title="Aniversariantes" author="Titans Araras">
      <Page size="A4" style={styles.page}>
        <PdfHeader title="Aniversariantes" subtitle={filterLabel} />
        <Text style={styles.title}>Aniversariantes do mês</Text>
        <Text style={styles.meta}>
          {filterLabel} · {athletes.length} atleta(s)
        </Text>

        <PdfTable
          rows={sorted}
          rowKey={(a) => a.id}
          emptyText="Nenhum aniversariante neste mês."
          columns={[
            { header: "Dia", flex: 0.7, align: "center", cell: (a) => ({ text: `${a.birth_date.slice(8, 10)}/${a.birth_date.slice(5, 7)}`, bold: true }) },
            { header: "Nome", flex: 3, cell: (a) => a.full_name },
            { header: "Telefone", flex: 1.6, cell: (a) => a.phone },
            { header: "Categoria", flex: 1.8, cell: (a) => categoryNames(a.categories) },
          ]}
          totals={[`${athletes.length}`, "aniversariante(s)", "", ""]}
        />

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
