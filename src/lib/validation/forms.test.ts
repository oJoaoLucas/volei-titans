import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { athleteFormSchema, parseAthleteFormData, publicAthleteFormSchema } from "./athlete";
import { eventSchema } from "./event";
import { categorySchema, paymentMethodSchema, settingsSchema } from "./misc";
import { noticeSchema } from "./notice";
import { parseTrialFormData, trialFormSchema } from "./trial";

const UUID = "123e4567-e89b-42d3-a456-426614174000";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-12T15:00:00Z"));
});
afterEach(() => vi.useRealTimers());

const adulto = {
  full_name: "Maria Souza", birth_date: "2000-05-10", phone: "(19) 99999-8888", email: "", cpf: "529.982.247-25", profession: "",
  category_ids: [UUID], emergency_name: "João", emergency_relationship: "", emergency_phone: "(19) 3333-4444",
  continuous_med: false, continuous_med_desc: "", drug_allergy: false, drug_allergy_desc: "", disease: false, disease_desc: "",
  uniform_size: "M", fee_amount: "", fee_due_day: "", adult_declaration: true,
  guardian_name: "", guardian_cpf: "", guardian_rg: "", guardian_phone: "",
  consent_lgpd: true, consent_terms: true, consent_image: true,
};

const issues = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) => (r.error?.issues ?? []).map((i) => i.path.join("."));

describe("athleteFormSchema", () => {
  it("adulto completo passa e campos vazios viram null", () => {
    const r = athleteFormSchema.safeParse(adulto);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.email).toBeNull();
      expect(r.data.fee_amount).toBeNull();
      expect(r.data.fee_due_day).toBeNull();
      expect(r.data.guardian_name).toBeNull();
    }
  });

  it("CPF inválido e nenhuma turma", () => {
    const r = athleteFormSchema.safeParse({ ...adulto, cpf: "111.111.111-11", category_ids: [] });
    expect(issues(r)).toEqual(expect.arrayContaining(["cpf", "category_ids"]));
  });

  it("menor de 18 exige todos os dados do responsável", () => {
    const r = athleteFormSchema.safeParse({ ...adulto, birth_date: "2010-01-01" });
    expect(issues(r)).toEqual(expect.arrayContaining(["guardian_name", "guardian_cpf", "guardian_rg", "guardian_phone"]));
  });

  it("completa 18 anos exatamente hoje: já não precisa de responsável", () => {
    expect(athleteFormSchema.safeParse({ ...adulto, birth_date: "2008-11-12" }).success).toBe(true);
    // faltando 1 dia para os 18
    expect(athleteFormSchema.safeParse({ ...adulto, birth_date: "2008-11-13" }).success).toBe(false);
  });

  it("menor com responsável válido passa", () => {
    const r = athleteFormSchema.safeParse({
      ...adulto, birth_date: "2010-01-01", adult_declaration: false,
      guardian_name: "Pai Souza", guardian_cpf: "111.444.777-35", guardian_rg: "12.345.678-9", guardian_phone: "(19) 98888-7777",
    });
    expect(r.success).toBe(true);
  });

  it("remédio/alergia/doença marcados exigem descrição", () => {
    const r = athleteFormSchema.safeParse({ ...adulto, continuous_med: true, drug_allergy: true, disease: true });
    expect(issues(r)).toEqual(expect.arrayContaining(["continuous_med_desc", "drug_allergy_desc", "disease_desc"]));
  });

  it("dia de vencimento só de 1 a 28", () => {
    expect(athleteFormSchema.safeParse({ ...adulto, fee_due_day: "28" }).success).toBe(true);
    expect(athleteFormSchema.safeParse({ ...adulto, fee_due_day: "29" }).success).toBe(false);
    expect(athleteFormSchema.safeParse({ ...adulto, fee_due_day: "0" }).success).toBe(false);
  });

  it("valor da mensalidade positivo", () => {
    expect(athleteFormSchema.safeParse({ ...adulto, fee_amount: "0" }).success).toBe(false);
    expect(athleteFormSchema.safeParse({ ...adulto, fee_amount: "-5" }).success).toBe(false);
    const r = athleteFormSchema.safeParse({ ...adulto, fee_amount: "80" });
    expect(r.success && r.data.fee_amount).toBe(80);
  });

  it("tamanho de uniforme fora da lista é recusado", () => {
    expect(athleteFormSchema.safeParse({ ...adulto, uniform_size: "XXL" }).success).toBe(false);
  });
});

describe("publicAthleteFormSchema", () => {
  it("exige e-mail, uniforme, declaração de maioridade e os 3 consentimentos", () => {
    const r = publicAthleteFormSchema.safeParse({
      ...adulto, uniform_size: "", adult_declaration: false, consent_lgpd: false, consent_terms: false, consent_image: false,
    });
    expect(issues(r)).toEqual(expect.arrayContaining(["email", "uniform_size", "adult_declaration", "consent_lgpd", "consent_terms", "consent_image"]));
  });
  it("tudo preenchido passa", () => {
    expect(publicAthleteFormSchema.safeParse({ ...adulto, email: "m@x.com" }).success).toBe(true);
  });
});

describe("parseAthleteFormData", () => {
  it("checkbox 'on' e 'true' valem; ausente é false; turmas em lista", () => {
    const fd = new FormData();
    fd.set("consent_lgpd", "on");
    fd.set("consent_terms", "true");
    fd.append("category_ids", "a");
    fd.append("category_ids", "b");
    const p = parseAthleteFormData(fd);
    expect(p.consent_lgpd).toBe(true);
    expect(p.consent_terms).toBe(true);
    expect(p.consent_image).toBe(false);
    expect(p.category_ids).toEqual(["a", "b"]);
    expect(p.full_name).toBe("");
  });
});

describe("eventSchema", () => {
  const ok = { title: "Amistoso", event_date: "2026-11-20", event_time: "19:30", location: "Ginásio", city: "Araras" };
  it("evento válido, com hora vazia ou ausente", () => {
    expect(eventSchema.safeParse(ok).success).toBe(true);
    expect(eventSchema.safeParse({ ...ok, event_time: "" }).success).toBe(true);
    expect(eventSchema.safeParse({ ...ok, event_time: undefined }).success).toBe(true);
  });
  it("título, data e hora inválidos", () => {
    expect(eventSchema.safeParse({ ...ok, title: " a " }).success).toBe(false);
    expect(eventSchema.safeParse({ ...ok, title: "x".repeat(81) }).success).toBe(false);
    expect(eventSchema.safeParse({ ...ok, event_date: "20/11/2026" }).success).toBe(false);
    expect(eventSchema.safeParse({ ...ok, event_time: "7:30" }).success).toBe(false);
  });
  // BUG: o regex aceita datas que não existem; o evento seria salvo e o banco/Date quebra ou rola para março.
  it("recusa data inexistente (30/02)", () => {
    expect(eventSchema.safeParse({ ...ok, event_date: "2026-02-30" }).success).toBe(false);
  });
});

describe("noticeSchema", () => {
  it("hora sem data é recusada; hora com data passa", () => {
    expect(noticeSchema.safeParse({ kind: "aviso", title: "Reunião", event_time: "19:00" }).success).toBe(false);
    expect(noticeSchema.safeParse({ kind: "aviso", title: "Reunião", event_date: "2026-11-20", event_time: "19:00" }).success).toBe(true);
    expect(noticeSchema.safeParse({ kind: "aviso", title: "Reunião", event_date: "", event_time: "" }).success).toBe(true);
  });
  it("tipo desconhecido recusado", () => {
    expect(noticeSchema.safeParse({ kind: "outro", title: "Reunião" }).success).toBe(false);
  });
});

describe("trialFormSchema", () => {
  const ok = { full_name: "Carlos Dias", phone: "(19) 99999-8888", category_ids: [], consent_contact: true };
  it("passa com telefone de 10 ou 11 dígitos", () => {
    expect(trialFormSchema.safeParse(ok).success).toBe(true);
    expect(trialFormSchema.safeParse({ ...ok, phone: "1933334444" }).success).toBe(true);
  });
  it("telefone sem DDD ou longo demais; sem autorização", () => {
    expect(trialFormSchema.safeParse({ ...ok, phone: "999998888" }).success).toBe(false);
    expect(trialFormSchema.safeParse({ ...ok, phone: "5519999998888" }).success).toBe(false);
    expect(trialFormSchema.safeParse({ ...ok, consent_contact: false }).success).toBe(false);
  });
  it("parseTrialFormData lê o checkbox", () => {
    const fd = new FormData();
    fd.set("consent_contact", "on");
    expect(parseTrialFormData(fd).consent_contact).toBe(true);
  });
});

describe("misc", () => {
  it("settingsSchema: limites", () => {
    expect(settingsSchema.safeParse({ fee_amount: "80", due_day: "10", min_attendance_pct: "75" }).success).toBe(true);
    expect(settingsSchema.safeParse({ fee_amount: "0", due_day: "10", min_attendance_pct: "75" }).success).toBe(false);
    expect(settingsSchema.safeParse({ fee_amount: "80", due_day: "29", min_attendance_pct: "75" }).success).toBe(false);
    expect(settingsSchema.safeParse({ fee_amount: "80", due_day: "10", min_attendance_pct: "101" }).success).toBe(false);
    expect(settingsSchema.safeParse({ fee_amount: "80", due_day: "10", min_attendance_pct: "0" }).success).toBe(true);
  });
  it("categorySchema: horário vazio vira null; dia 7 é inválido", () => {
    const r = categorySchema.parse({ name: "Turma A", training_time: "" });
    expect(r.training_time).toBeNull();
    expect(r.training_days).toEqual([]);
    expect(r.active).toBe(true);
    expect(categorySchema.safeParse({ name: "Turma A", training_days: [7] }).success).toBe(false);
  });
  it("paymentMethodSchema aceita só pix, dinheiro e cartão", () => {
    expect(paymentMethodSchema.safeParse("pix").success).toBe(true);
    expect(paymentMethodSchema.safeParse("boleto").success).toBe(false);
  });
});
