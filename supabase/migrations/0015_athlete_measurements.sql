-- Aplicada em 18/10/2026 pelo João no SQL Editor do Supabase.
-- Ficha técnica, medidas físicas: peso, altura, % de gordura, cintura e alcances (em pé, ataque, bloqueio).
-- IMC, massa magra e impulsão são calculados no servidor, não ficam guardados.
-- Peso e gordura são dados de saúde (LGPD, dado sensível): só o painel lê, pela service_role.
-- RLS ligado e sem policies, como nas outras tabelas.

create table if not exists public.athlete_measurements (
  id uuid primary key default gen_random_uuid(),
  -- excluir o atleta apaga as medidas junto
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  measured_on date not null,
  weight_kg numeric(5, 2) check (weight_kg between 20 and 250),
  height_cm numeric(5, 1) check (height_cm between 100 and 230),
  body_fat_pct numeric(4, 1) check (body_fat_pct between 2 and 70),
  -- métodos diferentes não dão números comparáveis, por isso fica anotado
  body_fat_method text check (body_fat_method in ('bioimpedancia', 'adipometro', 'outro')),
  waist_cm numeric(5, 1) check (waist_cm between 40 and 200),
  standing_reach_cm numeric(5, 1) check (standing_reach_cm between 120 and 320),
  attack_reach_cm numeric(5, 1) check (attack_reach_cm between 120 and 400),
  block_reach_cm numeric(5, 1) check (block_reach_cm between 120 and 400),
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- uma medição vazia não serve pra nada
  constraint athlete_measurements_not_empty check (
    num_nonnulls(weight_kg, height_cm, body_fat_pct, waist_cm, standing_reach_cm, attack_reach_cm, block_reach_cm) > 0
  )
);

create index if not exists athlete_measurements_athlete_idx
  on public.athlete_measurements (athlete_id, measured_on desc);

alter table public.athlete_measurements enable row level security;
