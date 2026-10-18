import path from "node:path";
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
