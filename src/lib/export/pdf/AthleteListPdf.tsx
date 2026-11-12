import { Document, Page, Text } from "@react-pdf/renderer";
import { styles, PdfHeader, PdfFooter, PdfTable, C } from "./shared";
import { formatDate, categoryNames } from "@/lib/utils/format";
import type { Athlete } from "@/lib/types";

const STATUS_LABEL: Record<string, string> = {
  pendente: "Pendente",
  ativo: "Ativo",
  inativo: "Inativo",
  recusado: "Recusado",
};
const STATUS_COLOR: Record<string, string> = { pendente: C.amber, ativo: C.green, inativo: C.muted, recusado: C.red };

export function AthleteListPdf({
  athletes,
  filterLabel,
  generatedAt,
}: {
  athletes: Athlete[];
  filterLabel: string;
  generatedAt: string;
}) {
  const count = (s: string) => athletes.filter((a) => a.status === s).length;
  const resumo = ["ativo", "pendente", "inativo", "recusado"]
    .filter((s) => count(s) > 0)
    .map((s) => `${STATUS_LABEL[s]}: ${count(s)}`)
    .join(" · ");

  return (
    <Document title="Lista de atletas" author="Titans Araras">
      <Page size="A4" style={styles.page}>
        <PdfHeader title="Lista de atletas" subtitle={filterLabel} />
        <Text style={styles.title}>Atletas</Text>
        <Text style={styles.meta}>
          {filterLabel} · {athletes.length} atleta(s){resumo ? ` · ${resumo}` : ""}
        </Text>

        <PdfTable
          rows={athletes}
          rowKey={(a) => a.id}
          emptyText="Nenhum atleta neste filtro."
          columns={[
            { header: "Nome", flex: 2.6, cell: (a) => a.full_name },
            { header: "Telefone", flex: 1.5, cell: (a) => a.phone },
            { header: "Turmas", flex: 1.6, cell: (a) => categoryNames(a.categories) },
            { header: "Uniforme", flex: 0.9, align: "center", cell: (a) => a.uniform_size ?? "-" },
            {
              header: "Status",
              flex: 1,
              align: "center",
              cell: (a) => ({ text: STATUS_LABEL[a.status] ?? a.status, color: STATUS_COLOR[a.status], bold: true }),
            },
            { header: "Inscrito em", flex: 1.1, align: "center", cell: (a) => formatDate(a.created_at.slice(0, 10)) },
          ]}
          totals={[`Total: ${athletes.length}`, "", "", "", "", ""]}
        />

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
