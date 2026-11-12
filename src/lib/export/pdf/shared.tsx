import path from "node:path";
import type { ReactNode } from "react";
import { StyleSheet, View, Text, Image, Font } from "@react-pdf/renderer";

Font.registerHyphenationCallback((word) => [word]);

export const styles = StyleSheet.create({
  page: { paddingTop: 90, paddingBottom: 50, paddingHorizontal: 32, fontSize: 9, fontFamily: "Helvetica" },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 70,
    backgroundColor: "#001854",
    paddingHorizontal: 32,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logo: { width: 36, height: 32 },
  headerTitle: { color: "#EEBB42", fontSize: 14, fontFamily: "Helvetica-Bold" },
  headerSubtitle: { color: "#FFFFFF", fontSize: 9, marginTop: 2 },
  title: { fontSize: 13, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  meta: { fontSize: 8, color: "#4A5268", marginBottom: 12 },
  table: { display: "flex", width: "auto" },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#D5D9E3" },
  thRow: { flexDirection: "row", backgroundColor: "#EEF1F8", fontFamily: "Helvetica-Bold" },
  td: { padding: 4, flexGrow: 1, flexBasis: 0 },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 32,
    right: 32,
    fontSize: 8,
    color: "#4A5268",
    flexDirection: "row",
    justifyContent: "space-between",
  },
});

const LOGO_PATH = path.join(process.cwd(), "public", "icons", "icon-192.png");

export function PdfHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={styles.header} fixed>
      {/* eslint-disable-next-line jsx-a11y/alt-text -- Image do react-pdf não é <img> e não aceita alt */}
      <Image src={LOGO_PATH} style={styles.logo} />
      <View>
        <Text style={styles.headerTitle}>TITANS ARARAS</Text>
        <Text style={styles.headerSubtitle}>
          {title} {subtitle ? `· ${subtitle}` : ""}
        </Text>
      </View>
    </View>
  );
}

export function PdfFooter({ generatedAt }: { generatedAt: string }) {
  return (
    <View style={styles.footer} fixed>
      <Text>Gerado em {generatedAt}</Text>
      <Text
        render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`}
      />
    </View>
  );
}

/** Paleta dos PDFs (azul-marinho e dourado do time; verde, vermelho e âmbar para situação). */
export const C = {
  navy: "#001854",
  gold: "#EEBB42",
  text: "#1B2133",
  muted: "#4A5268",
  line: "#D5D9E3",
  zebra: "#F5F7FB",
  green: "#12804A",
  red: "#C0262D",
  amber: "#B26A00",
  greenBg: "#E3F4EA",
  redBg: "#FBE7E8",
  amberBg: "#FCF0D6",
  soft: "#EEF1F8",
};

export type CellValue = string | { text: string; color?: string; bold?: boolean };
export type PdfColumn<T> = {
  header: string;
  /** Largura relativa da coluna (flex). */
  flex?: number;
  align?: "left" | "right" | "center";
  cell: (row: T, index: number) => CellValue;
};

const t = StyleSheet.create({
  headRow: { flexDirection: "row", backgroundColor: C.navy, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  headCell: { color: "#FFFFFF", fontFamily: "Helvetica-Bold", fontSize: 8, paddingVertical: 5, paddingHorizontal: 4 },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: C.line },
  cell: { paddingVertical: 4, paddingHorizontal: 4, fontSize: 8.5, color: C.text },
  totalRow: { flexDirection: "row", backgroundColor: C.soft, borderTopWidth: 1.2, borderTopColor: C.navy },
  totalCell: { paddingVertical: 5, paddingHorizontal: 4, fontSize: 8.5, fontFamily: "Helvetica-Bold", color: C.navy },
  empty: { padding: 10, color: C.muted, fontSize: 9 },
});

const alignStyle = (a?: "left" | "right" | "center") => ({ textAlign: a ?? "left" }) as const;

/**
 * Tabela padrão dos PDFs: cabeçalho azul-marinho que se repete em cada página,
 * linhas alternadas que não quebram no meio e linha de total opcional (mesma ordem das colunas).
 */
export function PdfTable<T>({
  columns,
  rows,
  totals,
  emptyText = "Nada para mostrar.",
  rowKey,
}: {
  columns: PdfColumn<T>[];
  rows: T[];
  totals?: CellValue[];
  emptyText?: string;
  rowKey?: (row: T, index: number) => string;
}) {
  const norm = (v: CellValue) => (typeof v === "string" ? { text: v } : v);
  return (
    <View>
      <View style={t.headRow} fixed>
        {columns.map((c, i) => (
          <Text key={i} style={[t.headCell, { flexGrow: c.flex ?? 1, flexBasis: 0 }, alignStyle(c.align)]}>
            {c.header}
          </Text>
        ))}
      </View>
      {rows.length === 0 && <Text style={t.empty}>{emptyText}</Text>}
      {rows.map((row, ri) => (
        <View key={rowKey ? rowKey(row, ri) : ri} style={[t.row, ri % 2 === 1 ? { backgroundColor: C.zebra } : {}]} wrap={false}>
          {columns.map((c, ci) => {
            const v = norm(c.cell(row, ri));
            return (
              <Text
                key={ci}
                style={[
                  t.cell,
                  { flexGrow: c.flex ?? 1, flexBasis: 0 },
                  alignStyle(c.align),
                  v.color ? { color: v.color } : {},
                  v.bold ? { fontFamily: "Helvetica-Bold" } : {},
                ]}
              >
                {v.text}
              </Text>
            );
          })}
        </View>
      ))}
      {totals && rows.length > 0 && (
        <View style={t.totalRow} wrap={false}>
          {columns.map((c, ci) => {
            const v = norm(totals[ci] ?? "");
            return (
              <Text key={ci} style={[t.totalCell, { flexGrow: c.flex ?? 1, flexBasis: 0 }, alignStyle(c.align), v.color ? { color: v.color } : {}]}>
                {v.text}
              </Text>
            );
          })}
        </View>
      )}
    </View>
  );
}

const sb = StyleSheet.create({
  wrap: { flexDirection: "row", gap: 6, marginBottom: 12 },
  box: { flexGrow: 1, flexBasis: 0, borderWidth: 0.8, borderColor: C.line, borderRadius: 4, paddingVertical: 6, paddingHorizontal: 8, backgroundColor: "#FFFFFF" },
  label: { fontSize: 7.5, color: C.muted, marginBottom: 2 },
  value: { fontSize: 12, fontFamily: "Helvetica-Bold", color: C.text },
});

/** Faixa de resumo: caixas lado a lado com rótulo pequeno e valor grande. */
export function SummaryBoxes({ items }: { items: { label: string; value: string; color?: string }[] }) {
  return (
    <View style={sb.wrap} wrap={false}>
      {items.map((it) => (
        <View key={it.label} style={sb.box}>
          <Text style={sb.label}>{it.label}</Text>
          <Text style={[sb.value, it.color ? { color: it.color } : {}]}>{it.value}</Text>
        </View>
      ))}
    </View>
  );
}

/** Título de seção com filete dourado. */
export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <View style={{ marginTop: 14, marginBottom: 6, borderBottomWidth: 1.5, borderBottomColor: C.gold, paddingBottom: 2 }} wrap={false} minPresenceAhead={60}>
      <Text style={{ fontSize: 11, fontFamily: "Helvetica-Bold", color: C.navy }}>{children}</Text>
    </View>
  );
}
