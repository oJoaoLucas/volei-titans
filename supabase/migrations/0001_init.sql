-- Titans Araras — schema inicial
-- Todo acesso é feito pelo servidor com a service_role key (bypassa RLS).
-- RLS fica ativo em todas as tabelas e NENHUMA policy é criada para anon/authenticated:
-- isso bloqueia totalmente o acesso direto pelo client (browser).

create extension if not exists pgcrypto;

-- ==========================================================
-- categories
-- ==========================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  training_days smallint[] not null default '{}', -- 0=domingo ... 6=sábado
  training_time time,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ==========================================================
-- athletes
-- ==========================================================
create table if not exists public.athletes (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  birth_date date not null,
  phone text not null,
  email text,
  cpf text not null unique,
  profession text,
  category_id uuid references public.categories(id) on delete set null,
  emergency_name text not null,
  emergency_phone text not null,
  continuous_med boolean not null default false,
  continuous_med_desc text,
  drug_allergy boolean not null default false,
  drug_allergy_desc text,
  disease boolean not null default false,
  disease_desc text,
  photo_path text,
  uniform_size text,
  status text not null default 'pendente' check (status in ('pendente','ativo','inativo','recusado')),
  rejection_reason text,
  consent_lgpd_at timestamptz,
  consent_terms_at timestamptz,
  consent_image_at timestamptz,
  source text not null check (source in ('link','admin')),
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

create index if not exists athletes_status_idx on public.athletes (status);
create index if not exists athletes_category_idx on public.athletes (category_id);
create index if not exists athletes_full_name_idx on public.athletes (full_name);

-- ==========================================================
-- trainings
-- ==========================================================
create table if not exists public.trainings (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  category_id uuid references public.categories(id) on delete set null, -- null = todas as categorias
  canceled boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists trainings_date_idx on public.trainings (date);
create index if not exists trainings_category_idx on public.trainings (category_id);

-- ==========================================================
-- attendance
-- ==========================================================
create table if not exists public.attendance (
  training_id uuid not null references public.trainings(id) on delete cascade,
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  status text not null check (status in ('presente','faltou','justificada')),
  reason text,
  primary key (training_id, athlete_id)
);

create index if not exists attendance_athlete_idx on public.attendance (athlete_id);

-- ==========================================================
-- monthly_fees
-- ==========================================================
create table if not exists public.monthly_fees (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  reference_month date not null, -- sempre dia 1 do mês de referência
  amount numeric(10,2) not null,
  due_date date not null,
  status text not null default 'pendente' check (status in ('pago','pendente')),
  paid_at timestamptz,
  payment_method text check (payment_method in ('pix','dinheiro','cartao')),
  created_at timestamptz not null default now(),
  unique (athlete_id, reference_month)
);

create index if not exists monthly_fees_reference_month_idx on public.monthly_fees (reference_month);
create index if not exists monthly_fees_status_idx on public.monthly_fees (status);

-- ==========================================================
-- settings (linha única, id fixo = 1)
-- ==========================================================
create table if not exists public.settings (
  id smallint primary key default 1 check (id = 1),
  fee_amount numeric(10,2) not null default 100,
  due_day smallint not null default 10 check (due_day between 1 and 28),
  min_attendance_pct smallint not null default 75 check (min_attendance_pct between 0 and 100)
);

insert into public.settings (id) values (1) on conflict (id) do nothing;

-- ==========================================================
-- audit_log
-- ==========================================================
create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_name text not null,
  action text not null,
  entity text not null,
  entity_id text,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_created_at_idx on public.audit_log (created_at desc);

-- ==========================================================
-- login_attempts / signup_attempts (rate limit)
-- ==========================================================
create table if not exists public.login_attempts (
  id bigserial primary key,
  ip text not null,
  attempted_at timestamptz not null default now()
);

create index if not exists login_attempts_ip_idx on public.login_attempts (ip, attempted_at);

create table if not exists public.signup_attempts (
  id bigserial primary key,
  ip text not null,
  attempted_at timestamptz not null default now()
);

create index if not exists signup_attempts_ip_idx on public.signup_attempts (ip, attempted_at);

-- ==========================================================
-- RLS: liga em tudo, sem nenhuma policy (bloqueio total pelo client;
-- só a service_role, usada no servidor, consegue ler/escrever)
-- ==========================================================
alter table public.categories enable row level security;
alter table public.athletes enable row level security;
alter table public.trainings enable row level security;
alter table public.attendance enable row level security;
alter table public.monthly_fees enable row level security;
alter table public.settings enable row level security;
alter table public.audit_log enable row level security;
alter table public.login_attempts enable row level security;
alter table public.signup_attempts enable row level security;

-- ==========================================================
-- Storage: bucket privado para fotos dos atletas
-- ==========================================================
insert into storage.buckets (id, name, public)
values ('athletes-photos', 'athletes-photos', false)
on conflict (id) do nothing;
-- storage.objects já vem com RLS ativo por padrão no Supabase e nenhuma
-- policy é criada aqui, então só a service_role acessa o bucket.
