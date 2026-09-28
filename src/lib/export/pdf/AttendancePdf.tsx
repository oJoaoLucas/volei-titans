import { Document, Page, View, Text } from "@react-pdf/renderer";
import { styles, PdfHeader, PdfFooter } from "./shared";
import { formatDate } from "@/lib/utils/format";
import type { AthleteAttendanceRow } from "@/lib/data/attendance-report";
import type { Training } from "@/lib/types";

const STATUS_LETTER: Record<string, string> = { presente: "P", faltou: "F", justificada: "J" };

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
  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <PdfHeader title="Presença do mês" subtitle={filterLabel} />
        <Text style={styles.title}>Presença do mês</Text>
        <Text style={styles.meta}>{filterLabel} · P = Presente, F = Faltou, J = Justificada</Text>

        <View style={styles.table}>
          <View style={styles.thRow}>
            <Text style={[styles.td, { flexGrow: 2 }]}>Atleta</Text>
            {trainings.map((t) => (
              <Text key={t.id} style={styles.td}>
                {formatDate(t.date).slice(0, 5)}
              </Text>
            ))}
            <Text style={styles.td}>%</Text>
          </View>
          {rows.map((row) => (
            <View style={styles.tr} key={row.athlete.id}>
              <Text style={[styles.td, { flexGrow: 2 }]}>{row.athlete.full_name}</Text>
              {trainings.map((t) => (
                <Text key={t.id} style={styles.td}>
                  {row.cells[t.id] ? STATUS_LETTER[row.cells[t.id] as string] : "—"}
                </Text>
              ))}
              <Text style={styles.td}>{row.pct !== null ? `${row.pct}%` : "—"}</Text>
            </View>
          ))}
        </View>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
