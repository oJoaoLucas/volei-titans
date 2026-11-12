import { Document, Page, Text } from "@react-pdf/renderer";
import { styles, PdfHeader, PdfFooter, PdfTable, C } from "./shared";
import { formatDate } from "@/lib/utils/format";
import type { AthleteAttendanceRow } from "@/lib/data/attendance-report";
import type { Training } from "@/lib/types";

const STATUS_LETTER: Record<string, string> = { presente: "P", faltou: "F", justificada: "J" };
const STATUS_COLOR: Record<string, string> = { presente: C.green, faltou: C.red, justificada: C.amber };

export function AttendancePdf({
  trainings,
  rows,
  filterLabel,
  generatedAt,
}: {
  trainings: Training[];
  rows: AthleteAttendanceRow[];
  filterLabel: string;
  generatedAt: string;
}) {
  const withPct = rows.filter((r) => r.pct !== null);
  const avg = withPct.length ? Math.round(withPct.reduce((s, r) => s + (r.pct as number), 0) / withPct.length) : null;
  // total de cada treino: quantos estavam presentes
  const presentIn = (id: string) => rows.filter((r) => r.cells[id] === "presente").length;

  return (
    <Document title={`Presença ${filterLabel}`} author="Titans Araras">
      <Page size="A4" orientation="landscape" style={styles.page}>
        <PdfHeader title="Presença do mês" subtitle={filterLabel} />
        <Text style={styles.title}>Presença do mês</Text>
        <Text style={styles.meta}>
          {filterLabel} · {trainings.length} treino(s) · {rows.length} atleta(s) · P = Presente, F = Faltou, J = Justificada
        </Text>

        <PdfTable
          rows={rows}
          rowKey={(r) => r.athlete.id}
          emptyText="Nenhum treino registrado neste período."
          columns={[
            { header: "Atleta", flex: 3.2, cell: (r) => r.athlete.full_name },
            ...trainings.map((tr) => ({
              header: formatDate(tr.date).slice(0, 5),
              flex: 0.6,
              align: "center" as const,
              cell: (r: AthleteAttendanceRow) => {
                const s = r.cells[tr.id] as string | undefined;
                return s ? { text: STATUS_LETTER[s], color: STATUS_COLOR[s], bold: true } : { text: "-", color: C.muted };
              },
            })),
            {
              header: "%",
              flex: 0.8,
              align: "right" as const,
              cell: (r: AthleteAttendanceRow) => (r.pct !== null ? { text: `${r.pct}%`, bold: true } : "-"),
            },
          ]}
          totals={["Presentes por treino", ...trainings.map((tr) => String(presentIn(tr.id))), avg !== null ? `${avg}%` : "-"]}
        />

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
