import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";
import { styles, PdfHeader, PdfFooter } from "./shared";
import { formatDate, categoryNames } from "@/lib/utils/format";
import type { Athlete } from "@/lib/types";

const local = StyleSheet.create({
  section: { marginBottom: 14 },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#001854",
    marginBottom: 6,
    textTransform: "uppercase",
  },
  row: { flexDirection: "row", marginBottom: 4 },
  field: { flexBasis: "50%", flexGrow: 1 },
  label: { fontSize: 7, color: "#4A5268" },
  value: { fontSize: 10 },
  consent: { fontSize: 8, color: "#4A5268", marginBottom: 2 },
});

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={local.field}>
      <Text style={local.label}>{label}</Text>
      <Text style={local.value}>{value || "—"}</Text>
    </View>
  );
}

export function AthleteFichaPdf({ athlete, generatedAt }: { athlete: Athlete; generatedAt: string }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeader title="Ficha do atleta" subtitle={athlete.full_name} />
        <Text style={styles.title}>{athlete.full_name}</Text>
        <Text style={styles.meta}>Turmas: {categoryNames(athlete.categories)}</Text>

        <View style={local.section}>
          <Text style={local.sectionTitle}>Dados pessoais</Text>
          <View style={local.row}>
            <Field label="Data de nascimento" value={formatDate(athlete.birth_date)} />
            <Field label="CPF" value={athlete.cpf} />
          </View>
          <View style={local.row}>
            <Field label="Telefone" value={athlete.phone} />
            <Field label="E-mail" value={athlete.email ?? ""} />
          </View>
          <View style={local.row}>
            <Field label="Profissão" value={athlete.profession ?? ""} />
            <Field label="Uniforme" value={athlete.uniform_size ?? ""} />
          </View>
        </View>

        <View style={local.section}>
          <Text style={local.sectionTitle}>Contato de urgência</Text>
          <View style={local.row}>
            <Field label="Nome" value={athlete.emergency_name} />
            <Field label="Parentesco" value={athlete.emergency_relationship ?? ""} />
            <Field label="Telefone" value={athlete.emergency_phone} />
          </View>
        </View>

        {athlete.guardian_name && (
          <View style={local.section}>
            <Text style={local.sectionTitle}>Responsável (menor de idade)</Text>
            <View style={local.row}>
              <Field label="Nome" value={athlete.guardian_name} />
              <Field label="CPF" value={athlete.guardian_cpf ?? ""} />
              <Field label="RG" value={athlete.guardian_rg ?? ""} />
              <Field label="Telefone" value={athlete.guardian_phone ?? ""} />
            </View>
          </View>
        )}

        <View style={local.section}>
          <Text style={local.sectionTitle}>Saúde</Text>
          <View style={local.row}>
            <Field
              label="Medicamento contínuo"
              value={athlete.continuous_med ? athlete.continuous_med_desc || "Sim" : "Não"}
            />
            <Field
              label="Alergia a remédio"
              value={athlete.drug_allergy ? athlete.drug_allergy_desc || "Sim" : "Não"}
            />
          </View>
          <View style={local.row}>
            <Field label="Doença" value={athlete.disease ? athlete.disease_desc || "Sim" : "Não"} />
          </View>
        </View>

        <View style={local.section}>
          <Text style={local.sectionTitle}>Consentimentos</Text>
          <Text style={local.consent}>
            LGPD: {athlete.consent_lgpd_at ? formatDate(athlete.consent_lgpd_at) : "—"}
          </Text>
          <Text style={local.consent}>
            Termo de responsabilidade: {athlete.consent_terms_at ? formatDate(athlete.consent_terms_at) : "—"}
          </Text>
          <Text style={local.consent}>
            Uso de imagem: {athlete.consent_image_at ? formatDate(athlete.consent_image_at) : "—"}
          </Text>
        </View>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
