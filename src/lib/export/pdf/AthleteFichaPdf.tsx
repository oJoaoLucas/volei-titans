import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import { styles, PdfHeader, PdfFooter } from "./shared";
import { formatDate, formatDateTime, categoryNames, formatCpfInput } from "@/lib/utils/format";
import { SCREENING_QUESTIONS, TERMS, type ConsentKind } from "@/lib/terms-v2";
import type { Athlete } from "@/lib/types";
import type { HealthScreening } from "@/lib/data/ficha-completa";

export type FichaConsent = {
  kind: ConsentKind;
  accepted: boolean;
  terms_version: string;
  accepted_by_name: string;
  relationship: string | null;
  created_at: string;
  text_hash: string | null;
};

const CERT_LABEL: Record<string, string> = { entregue: "Entregue", pendente: "Pendente", nao_exigido: "Não exigido" };

function termName(kind: ConsentKind) {
  if (kind === "maioridade") return "Declaração de maioridade";
  if (kind === "responsavel_legal") return "Declaração do responsável legal";
  return TERMS.find((t) => t.kind === kind)?.title ?? kind;
}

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
  qRow: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#D5D9E3", paddingVertical: 2 },
  qText: { flexGrow: 1, flexBasis: 0, fontSize: 8, paddingRight: 6 },
  qAns: { width: 30, fontSize: 8, textAlign: "right", fontFamily: "Helvetica-Bold" },
  cRow: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#D5D9E3", paddingVertical: 3 },
  cTerm: { flexBasis: "30%", fontSize: 8, paddingRight: 6 },
  cOk: { width: 38, fontSize: 8, fontFamily: "Helvetica-Bold" },
  cVer: { flexBasis: "17%", fontSize: 7 },
  cWhen: { flexBasis: "17%", fontSize: 7 },
  cWho: { flexGrow: 1, flexBasis: 0, fontSize: 7 },
  cHash: { width: 62, fontSize: 7, fontFamily: "Courier" },
});

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={local.field}>
      <Text style={local.label}>{label}</Text>
      <Text style={local.value}>{value || "-"}</Text>
    </View>
  );
}

export function AthleteFichaPdf({
  athlete,
  generatedAt,
  screening,
  consents,
  signature,
}: {
  athlete: Athlete;
  generatedAt: string;
  screening?: HealthScreening | null;
  consents?: FichaConsent[];
  /** PNG da assinatura desenhada; ausente em fichas antigas */
  signature?: Buffer | null;
}) {
  const hasConsents = !!consents && consents.length > 0;
  const address = [
    [athlete.address_street, athlete.address_number].filter(Boolean).join(", "),
    athlete.address_complement,
    athlete.address_district,
  ]
    .filter(Boolean)
    .join(" - ");
  const cityState = [athlete.address_city, athlete.address_state].filter(Boolean).join("/");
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
            <Field label="CPF" value={formatCpfInput(athlete.cpf)} />
          </View>
          <View style={local.row}>
            <Field label="RG" value={athlete.rg ?? ""} />
            <Field
              label="Nº de registro"
              value={athlete.registration_number != null ? String(athlete.registration_number) : ""}
            />
          </View>
          <View style={local.row}>
            <Field label="Endereço" value={address} />
            <Field label="Cidade/UF" value={cityState} />
            <Field label="CEP" value={(athlete.address_cep ?? "").replace(/^(\d{5})(\d{3})$/, "$1-$2")} />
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
              <Field label="CPF" value={formatCpfInput(athlete.guardian_cpf ?? "")} />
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

        {screening && (
          <View style={local.section} wrap={false}>
            <Text style={local.sectionTitle}>Triagem de saúde</Text>
            <Text style={local.consent}>
              Assinada em {formatDate(screening.signed_at)} por {screening.signed_by_name} · Válida até{" "}
              {formatDate(screening.valid_until)} · Atestado médico: {CERT_LABEL[screening.certificate_status] ?? "-"}
            </Text>
            {SCREENING_QUESTIONS.map((q, i) => {
              const a = screening.answers?.[`q${i + 1}`];
              return (
                <View key={i} style={local.qRow}>
                  <Text style={local.qText}>{i + 1}. {q}</Text>
                  <Text style={local.qAns}>{a === true ? "SIM" : a === false ? "NÃO" : "-"}</Text>
                </View>
              );
            })}
            {screening.details ? <Text style={[local.consent, { marginTop: 4 }]}>Detalhes: {screening.details}</Text> : null}
          </View>
        )}

        {hasConsents ? (
          <View style={local.section} wrap={false}>
            <Text style={local.sectionTitle}>Aceites e assinatura eletrônica</Text>
            <View style={[local.cRow, { backgroundColor: "#EEF1F8" }]}>
              <Text style={[local.cTerm, { fontFamily: "Helvetica-Bold" }]}>Termo</Text>
              <Text style={[local.cOk, { fontSize: 7 }]}>Aceitou</Text>
              <Text style={[local.cVer, { fontFamily: "Helvetica-Bold" }]}>Versão</Text>
              <Text style={[local.cWhen, { fontFamily: "Helvetica-Bold" }]}>Data e hora</Text>
              <Text style={[local.cWho, { fontFamily: "Helvetica-Bold" }]}>Quem aceitou</Text>
              <Text style={[local.cHash, { fontFamily: "Helvetica-Bold" }]}>Hash</Text>
            </View>
            {consents!.map((c) => (
              <View key={c.kind} style={local.cRow}>
                <Text style={local.cTerm}>{termName(c.kind)}</Text>
                <Text style={local.cOk}>{c.accepted ? "SIM" : "NÃO"}</Text>
                <Text style={local.cVer}>{c.terms_version}</Text>
                <Text style={local.cWhen}>{formatDateTime(c.created_at)}</Text>
                <Text style={local.cWho}>
                  {c.accepted_by_name}
                  {c.relationship ? ` (${c.relationship})` : ""}
                </Text>
                <Text style={local.cHash}>{c.text_hash ? c.text_hash.slice(0, 12) : "-"}</Text>
              </View>
            ))}
            <Text style={[local.consent, { marginTop: 4 }]}>
              Aceites registrados eletronicamente; o hash identifica o texto exato aceito.
            </Text>
            {signature && screening ? (
              <View style={{ marginTop: 8 }} wrap={false}>
                {/* eslint-disable-next-line jsx-a11y/alt-text -- Image do react-pdf, sem alt */}
                <Image src={signature} style={{ width: 200, height: 70, objectFit: "contain", borderWidth: 0.5, borderColor: "#D5D9E3" }} />
                <Text style={[local.consent, { marginTop: 2 }]}>
                  Assinado com o dedo por {screening.signed_by_name} em {formatDateTime(screening.signed_at)} · versão dos termos{" "}
                  {consents![0]?.terms_version ?? "-"}
                </Text>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={local.section}>
            <Text style={local.sectionTitle}>Consentimentos</Text>
            <Text style={local.consent}>
              LGPD: {athlete.consent_lgpd_at ? formatDate(athlete.consent_lgpd_at) : "-"}
            </Text>
            <Text style={local.consent}>
              Termo de responsabilidade: {athlete.consent_terms_at ? formatDate(athlete.consent_terms_at) : "-"}
            </Text>
            <Text style={local.consent}>
              Uso de imagem: {athlete.consent_image_at ? formatDate(athlete.consent_image_at) : "-"}
            </Text>
          </View>
        )}

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
