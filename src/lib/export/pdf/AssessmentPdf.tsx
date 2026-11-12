import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";
import { styles, PdfHeader, PdfFooter } from "./shared";
import { formatDate } from "@/lib/utils/format";
import { compare, fmt, indicatorMeta, LEVELS, SKILLS, type Change } from "@/lib/avaliacao/protocolo";
import type { FullAssessment } from "@/lib/data/avaliacoes";

const GROUPS: { title: string; keys: string[] }[] = [
  { title: "Corpo e saltos", keys: ["altura", "massa", "imc", "envergadura", "salto_bloqueio", "salto_ataque", "cmj"] },
  { title: "Agilidade e velocidade", keys: ["agility_dir", "agility_esq", "vel10"] },
  { title: "Core e flexibilidade", keys: ["prancha", "wells", "medball"] },
  { title: "Fundamentos (0 a 3)", keys: [...SKILLS.map((s) => `media_${s.key}`), "media_tecnica"] },
  { title: "Controle de bola", keys: ["toque30"] },
  { title: "Tática (1 a 5)", keys: ["media_tatica"] },
];

const local = StyleSheet.create({
  section: { marginBottom: 14 },
  sectionTitle: { fontSize: 10, fontFamily: "Helvetica-Bold", color: "#001854", marginBottom: 6, textTransform: "uppercase" },
  groupTitle: { fontSize: 9, fontFamily: "Helvetica-Bold", color: "#001854", marginTop: 8, marginBottom: 3 },
  cName: { flexBasis: "30%", flexGrow: 0, flexShrink: 0, padding: 4 },
  cVal: { flexGrow: 1, flexBasis: 0, padding: 4, textAlign: "right" },
  cChange: { flexBasis: "24%", flexGrow: 0, flexShrink: 0, padding: 4, textAlign: "right" },
  bold: { fontFamily: "Helvetica-Bold" },
  barRow: { flexDirection: "row", alignItems: "center", marginBottom: 5 },
  barLabel: { width: 70, fontSize: 9 },
  barTrack: { flexGrow: 1, height: 8, backgroundColor: "#EEF1F8", borderRadius: 2 },
  barNow: { height: 8, backgroundColor: "#001854", borderRadius: 2 },
  barPrev: { height: 5, backgroundColor: "#EEBB42", borderRadius: 2, marginTop: 1 },
  barValue: { width: 62, fontSize: 8, textAlign: "right" },
  legend: { flexDirection: "row", gap: 12, marginBottom: 6, fontSize: 8, color: "#4A5268" },
  text: { fontSize: 9, marginBottom: 3, lineHeight: 1.35 },
  muted: { fontSize: 8, color: "#4A5268" },
  li: { fontSize: 9, marginBottom: 2 },
  goalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3, borderBottomWidth: 0.5, borderBottomColor: "#D5D9E3" },
});

function changeText(key: string, c: Change | null): { text: string; color: string } {
  if (!c) return { text: "-", color: "#4A5268" };
  const meta = indicatorMeta(key);
  const sign = c.diff > 0 ? "+" : "";
  const val = `${sign}${c.diff.toFixed(meta.decimals).replace(".", ",")}`;
  switch (c.status) {
    case "melhorou": return { text: `melhorou (${val})`, color: "#15803D" };
    case "piorou": return { text: `piorou (${val})`, color: "#B91C1C" };
    case "mudou": return { text: `mudou (${val})`, color: "#4A5268" };
    case "tendencia_melhor": return { text: `tendência: melhora (${val})`, color: "#15803D" };
    case "tendencia_pior": return { text: `tendência: piora (${val})`, color: "#B91C1C" };
    default: return { text: "sem mudança", color: "#4A5268" };
  }
}

export function AssessmentPdf({
  athleteName,
  assessment,
  columns,
  previous,
  generatedAt,
  frequency,
}: {
  athleteName: string;
  assessment: FullAssessment;
  /** avaliações exibidas na tabela, da mais antiga para a atual (a última é `assessment`) */
  columns: FullAssessment[];
  previous: FullAssessment | null;
  generatedAt: string;
  /** presença nos treinos desde a avaliação anterior (ou nos 90 dias antes da 1ª) */
  frequency?: { since: string; until: string; presente: number; total: number; pct: number | null } | null;
}) {
  const now = assessment.indicators;
  const prevCol = columns.length > 1 ? columns[columns.length - 2] : null;
  const op = assessment.opinion;
  const levelName = LEVELS.find(([k]) => k === op?.level)?.[1] ?? "-";
  const prevGoals = previous?.goals ?? [];

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeader title="Avaliação do atleta" subtitle={athleteName} />
        <Text style={styles.title}>{athleteName}</Text>
        <Text style={styles.meta}>
          {assessment.number}ª avaliação · {formatDate(assessment.assessed_on)} · Avaliador: {assessment.evaluator || "-"}
        </Text>
        {frequency && (
          <Text style={styles.meta}>
            Frequência nos treinos de {formatDate(frequency.since)} a {formatDate(frequency.until)}:{" "}
            {frequency.total ? `${frequency.pct}% (${frequency.presente} de ${frequency.total})` : "sem chamada fechada no período"}
            {now.agility_dir != null && now.agility_esq != null && now.agility_dir !== now.agility_esq
              ? ` · Pro-Agility: melhor lado ${now.agility_dir < now.agility_esq ? "direita" : "esquerda"}, ${Math.abs(now.agility_dir - now.agility_esq).toFixed(2).replace(".", ",")} s de diferença`
              : ""}
          </Text>
        )}

        <View style={local.section}>
          <Text style={local.sectionTitle}>Evolução</Text>
          {GROUPS.map((g) => {
            const rows = g.keys.filter((k) => columns.some((c) => c.indicators[k] != null));
            if (!rows.length) return null;
            return (
              <View key={g.title}>
                <Text style={local.groupTitle}>{g.title}</Text>
                <View style={styles.table}>
                  <View style={styles.thRow} wrap={false}>
                    <Text style={local.cName}>Indicador</Text>
                    {columns.map((c) => (
                      <Text key={c.id} style={local.cVal}>{c.number}ª · {formatDate(c.assessed_on).slice(0, 5)}</Text>
                    ))}
                    <Text style={local.cChange}>Mudança</Text>
                  </View>
                  {rows.map((k) => {
                    const ch = changeText(k, prevCol ? compare(k, now[k], prevCol.indicators[k]) : null);
                    return (
                      <View key={k} style={styles.tr} wrap={false}>
                        <Text style={local.cName}>{indicatorMeta(k).name}</Text>
                        {columns.map((c, i) => (
                          <Text key={c.id} style={i === columns.length - 1 ? [local.cVal, local.bold] : local.cVal}>
                            {fmt(k, c.indicators[k])}
                          </Text>
                        ))}
                        <Text style={[local.cChange, { color: ch.color }]}>{ch.text}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}
          <Text style={[local.muted, { marginTop: 6 }]}>
            Mudanças menores que o erro de medida de cada teste aparecem como &quot;sem mudança&quot;.
          </Text>
        </View>

        <View style={local.section} wrap={false}>
          <Text style={local.sectionTitle}>Fundamentos (média de 0 a 3)</Text>
          <View style={local.legend}>
            <Text>Azul: avaliação atual</Text>
            {previous && <Text>Dourado: avaliação anterior</Text>}
          </View>
          {SKILLS.map((s) => {
            const k = `media_${s.key}`;
            const a = now[k];
            const b = previous?.indicators[k] ?? null;
            if (a == null && b == null) return null;
            const w = (v: number | null) => `${Math.max(0, Math.min(100, ((v ?? 0) / 3) * 100))}%`;
            return (
              <View key={s.key} style={local.barRow}>
                <Text style={local.barLabel}>{s.name}</Text>
                <View style={local.barTrack}>
                  <View style={[local.barNow, { width: w(a) }]} />
                  {b != null && <View style={[local.barPrev, { width: w(b) }]} />}
                </View>
                <Text style={local.barValue}>{fmt(k, a)}{b != null ? ` / ${fmt(k, b)}` : ""}</Text>
              </View>
            );
          })}
        </View>

        <View style={local.section}>
          <Text style={local.sectionTitle}>Parecer do professor</Text>
          <Text style={local.text}>Nível: {levelName}</Text>
          {op?.suggested_position ? <Text style={local.text}>Posição sugerida: {op.suggested_position}</Text> : null}
          <Text style={[local.text, local.bold]}>Pontos fortes</Text>
          {op?.strengths?.length ? op.strengths.map((s, i) => <Text key={i} style={local.li}>• {s}</Text>) : <Text style={local.li}>-</Text>}
          <Text style={[local.text, local.bold, { marginTop: 4 }]}>A desenvolver</Text>
          {op?.improvements?.length ? op.improvements.map((s, i) => <Text key={i} style={local.li}>• {s}</Text>) : <Text style={local.li}>-</Text>}
          <Text style={[local.text, local.bold, { marginTop: 4 }]}>Recomendações</Text>
          <Text style={local.text}>{op?.recommendations || "-"}</Text>
        </View>

        <View style={local.section} wrap={false}>
          <Text style={local.sectionTitle}>Metas para a próxima avaliação</Text>
          {assessment.goals.length ? (
            assessment.goals.map((g, i) => (
              <View key={g.id ?? i} style={local.goalRow}>
                <Text style={{ flexGrow: 1, flexBasis: 0 }}>{g.description}</Text>
                <Text style={{ width: 90, textAlign: "right" }}>
                  {g.target != null ? `alvo: ${fmt(g.indicator, g.target)}` : "-"}
                </Text>
              </View>
            ))
          ) : (
            <Text style={local.li}>-</Text>
          )}
          {assessment.next_date ? <Text style={[local.muted, { marginTop: 4 }]}>Próxima avaliação: {formatDate(assessment.next_date)}</Text> : null}
        </View>

        {prevGoals.length > 0 && (
          <View style={local.section} wrap={false}>
            <Text style={local.sectionTitle}>Metas da avaliação anterior ({previous!.number}ª)</Text>
            {prevGoals.map((g, i) => (
              <View key={g.id ?? i} style={local.goalRow}>
                <Text style={{ flexGrow: 1, flexBasis: 0 }}>
                  {g.description}
                  {g.target != null ? ` (alvo: ${fmt(g.indicator, g.target)})` : ""}
                </Text>
                <Text style={{ width: 80, textAlign: "right", color: g.achieved === true ? "#15803D" : g.achieved === false ? "#B91C1C" : "#4A5268" }}>
                  {g.achieved === true ? "Atingida" : g.achieved === false ? "Não atingida" : "-"}
                </Text>
              </View>
            ))}
          </View>
        )}

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
