export type AthleteStatus = "pendente" | "ativo" | "inativo" | "recusado";
export type AthleteSource = "link" | "admin";
export type AttendanceStatus = "presente" | "faltou" | "justificada";
export type FeeStatus = "pago" | "pendente";
export type PaymentMethod = "pix" | "dinheiro" | "cartao";

export type Category = {
  id: string;
  name: string;
  training_days: number[];
  training_time: string | null;
  active: boolean;
  created_at: string;
};

export type Athlete = {
  id: string;
  full_name: string;
  /** ficha completa (migration 0019): ficam vazios até o atleta preencher na área dele */
  rg?: string | null;
  address_street?: string | null;
  address_number?: string | null;
  address_complement?: string | null;
  address_district?: string | null;
  address_city?: string | null;
  address_state?: string | null;
  address_cep?: string | null;
  registration_number?: number | null;
  /** uso da associação (migration 0024): só a comissão vê */
  is_captain?: boolean;
  staff_notes?: string | null;
  birth_date: string;
  phone: string;
  email: string | null;
  cpf: string;
  profession: string | null;
  emergency_name: string;
  emergency_relationship: string | null;
  adult_declared_at: string | null;
  guardian_name: string | null;
  guardian_cpf: string | null;
  guardian_rg: string | null;
  guardian_phone: string | null;
  emergency_phone: string;
  continuous_med: boolean;
  continuous_med_desc: string | null;
  drug_allergy: boolean;
  drug_allergy_desc: string | null;
  disease: boolean;
  disease_desc: string | null;
  photo_path: string | null;
  uniform_size: string | null;
  /** valor da mensalidade do atleta (null = usa o padrão das configurações) */
  fee_amount: string | null;
  /** dia do vencimento (1 a 28) do atleta (null = usa o padrão) */
  fee_due_day: number | null;
  status: AthleteStatus;
  /** posição principal em quadra (migration 0014; atualizada pela última avaliação que trouxer uma) */
  position: string | null;
  rejection_reason: string | null;
  consent_lgpd_at: string | null;
  consent_terms_at: string | null;
  consent_image_at: string | null;
  source: AthleteSource;
  created_at: string;
  approved_at: string | null;
  /** Turmas do atleta (tabela athlete_categories) */
  categories: Category[];
};

export type Training = {
  id: string;
  date: string;
  category_id: string | null;
  canceled: boolean;
  notes: string | null;
  /** técnico (opcional) da chamada: um atleta da turma Comissão Técnica */
  coach_athlete_id: string | null;
  /** vazio = chamada em andamento; preenchido = fechada (só a fechada entra nos relatórios) */
  closed_at: string | null;
  created_at: string;
  categories?: Category | null;
  coach?: { full_name: string } | null;
};

export type Attendance = {
  training_id: string;
  athlete_id: string;
  status: AttendanceStatus;
  reason: string | null;
};

export type MonthlyFee = {
  id: string;
  athlete_id: string;
  reference_month: string;
  amount: string;
  due_date: string;
  status: FeeStatus;
  paid_at: string | null;
  payment_method: PaymentMethod | null;
  receipt_path?: string | null;
  created_at: string;
  athletes?: Athlete | null;
};

export type Settings = {
  id: number;
  fee_amount: string;
  due_day: number;
  min_attendance_pct: number;
};

export type TrialStatus = "novo" | "agendada" | "compareceu" | "desistiu";

/** Pedido de aula experimental feito pelo link público. */
export type TrialRequest = {
  id: string;
  full_name: string;
  phone: string;
  category_ids: string[];
  status: TrialStatus;
  scheduled_date: string | null;
  admin_note: string | null;
  consent_contact_at: string;
  created_at: string;
};

export type NoticeKind = "aviso" | "lembrete" | "reuniao";

/** Item do quadro da equipe. Sem data fica até alguém remover; com data some depois dela. */
export type TeamNotice = {
  id: string;
  kind: NoticeKind;
  title: string;
  body: string | null;
  event_date: string | null;
  event_time: string | null;
  created_by: string | null;
  created_at: string;
};

/** Evento da agenda do time (amistoso, jogo, festa). Só a comissão vê. */
export type TeamEvent = {
  id: string;
  title: string;
  event_date: string;
  event_time: string | null;
  location: string;
  city: string;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

/** Etiquetas do filtro da galeria do site (mesma lista do check da migration 0012). */
export const GALLERY_TAGS = ["feminino", "masculino", "jogos", "treinos"] as const;
export type GalleryTag = (typeof GALLERY_TAGS)[number];

export type GalleryPhoto = {
  id: string;
  storage_path: string;
  width: number;
  height: number;
  caption: string | null;
  tags: GalleryTag[];
  taken_on: string | null;
  published: boolean;
  featured: boolean;
  created_by: string | null;
  created_at: string;
};

/** Notícia do site (migration 0029). A capa mora no bucket site-gallery. */
export type SiteNews = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  news_date: string;
  cover_path: string | null;
  cover_width: number | null;
  cover_height: number | null;
  instagram_url: string | null;
  published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};
