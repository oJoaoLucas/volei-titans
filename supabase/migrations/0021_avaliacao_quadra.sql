-- Avaliação em quadra do Ciclo 360° (Fase 4): medidas, testes físicos com tentativas, fundamentos com nota
-- 0 a 3 por bola, tática 1 a 5, parecer e metas. Tudo pendurado numa avaliação ("pai").
-- A ficha técnica antiga (0019/0014: notas 0 a 10, medidas) continua como histórico, sem conversão.
-- RLS ligado e sem policies em tudo: só o servidor (service_role) acessa, como nas outras tabelas.

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  number integer not null,                       -- 1ª, 2ª, 3ª... do atleta
  kind text not null check (kind in ('inicial', 'reavaliacao')),
  assessed_on date not null,
  evaluator text,
  position text,
  trainings_per_week smallint check (trainings_per_week between 0 and 14),
  pain_today text check (pain_today is null or char_length(pain_today) <= 500),
  conditions text check (conditions is null or char_length(conditions) <= 500),
  status text not null default 'rascunho' check (status in ('rascunho', 'fechada')),
  released_at timestamptz,                       -- liberada para o atleta ver
  next_date date,
  video_link text check (video_link is null or char_length(video_link) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (athlete_id, number)
);
create index if not exists assessments_athlete_idx on public.assessments (athlete_id, assessed_on desc);
create index if not exists assessments_next_idx on public.assessments (next_date) where status = 'fechada';

-- resultados de medidas e testes: uma linha por tentativa (o cadastro dos testes fica no código)
create table if not exists public.assessment_results (
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  test_key text not null check (test_key ~ '^[a-z0-9_]+$'),
  attempt smallint not null check (attempt between 1 and 5),
  value numeric(7, 2),
  not_done_reason text check (not_done_reason is null or char_length(not_done_reason) <= 120),
  primary key (assessment_id, test_key, attempt),
  constraint assessment_results_value_or_reason check (value is not null or not_done_reason is not null)
);

-- fundamentos: até 10 notas de 0 a 3 por fundamento, só as bolas executadas, na ordem
create table if not exists public.assessment_skills (
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  skill text not null check (skill in ('saque', 'recepcao', 'levantamento', 'ataque', 'bloqueio', 'defesa')),
  scores smallint[] not null default '{}',
  serve_type text,
  technique text check (technique is null or technique in ('desenvolvimento', 'adequada', 'referencia')),
  notes text check (notes is null or char_length(notes) <= 500),
  primary key (assessment_id, skill),
  constraint assessment_skills_scores check (array_length(scores, 1) is null or array_length(scores, 1) <= 10),
  constraint assessment_skills_range check (scores <@ array[0, 1, 2, 3]::smallint[])
);

-- tática e comportamento no jogo-treino: 1 a 5
create table if not exists public.assessment_tactics (
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  criterion text not null check (criterion ~ '^[a-z_]+$'),
  score smallint not null check (score between 1 and 5),
  primary key (assessment_id, criterion)
);

-- parecer do professor
create table if not exists public.assessment_opinions (
  assessment_id uuid primary key references public.assessments(id) on delete cascade,
  level text check (level in ('iniciante', 'intermediario', 'avancado')),
  suggested_category_id uuid references public.categories(id) on delete set null,
  suggested_position text,
  strengths text[] not null default '{}',
  improvements text[] not null default '{}',
  recommendations text check (recommendations is null or char_length(recommendations) <= 1000),
  updated_at timestamptz not null default now()
);

-- metas com número, conferidas na reavaliação seguinte
create table if not exists public.assessment_goals (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  indicator text not null check (char_length(indicator) between 1 and 60),
  description text not null check (char_length(description) between 2 and 200),
  target numeric(7, 2),
  achieved boolean,
  checked_at timestamptz
);
create index if not exists assessment_goals_assessment_idx on public.assessment_goals (assessment_id);

do $$
declare t text;
begin
  foreach t in array array['assessments', 'assessment_results', 'assessment_skills', 'assessment_tactics', 'assessment_opinions', 'assessment_goals']
  loop
    execute format('alter table public.%I enable row level security', t);
    if not exists (select 1 from pg_trigger where tgname = 'notify_change_' || t and tgrelid = ('public.' || t)::regclass) then
      execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.notify_change()', 'notify_change_' || t, t);
    end if;
  end loop;
end;
$$;
