-- Aplicada em 18/10/2026 pelo João no SQL Editor do Supabase.
-- Ficha técnica: avaliações periódicas de cada atleta, com nota de 0 a 10 por critério.
-- Os fundamentos e critérios ficam no código (src/lib/ficha/fundamentos.ts); aqui só a chave do critério.
-- Nota do fundamento e nota geral são calculadas no servidor, não ficam guardadas.
-- RLS ligado e sem policies: só o servidor (service_role) acessa, como nas outras tabelas.
-- Os avisos em tempo real já chegam pelo audit_log (cada avaliação gravada registra uma ação).

-- posição principal de hoje (a de cada avaliação fica na própria avaliação)
alter table public.athletes
  add column if not exists position text
  check (position in ('levantador', 'oposto', 'ponteiro', 'central', 'libero', 'universal'));

create table if not exists public.athlete_evaluations (
  id uuid primary key default gen_random_uuid(),
  -- excluir o atleta apaga a ficha junto (o painel promete "apaga de vez")
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  evaluated_on date not null,
  -- quem avaliou: pessoa da turma Comissão Técnica; se ela for excluída, o nome copiado fica
  evaluator_athlete_id uuid references public.athletes(id) on delete set null,
  evaluator_name text,
  position text check (position in ('levantador', 'oposto', 'ponteiro', 'central', 'libero', 'universal')),
  notes text check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists athlete_evaluations_athlete_idx
  on public.athlete_evaluations (athlete_id, evaluated_on desc);
create index if not exists athlete_evaluations_date_idx
  on public.athlete_evaluations (evaluated_on desc);

-- uma linha por critério avaliado; critério sem nota = sem linha ("não avaliado" é diferente de 0)
create table if not exists public.athlete_evaluation_scores (
  evaluation_id uuid not null references public.athlete_evaluations(id) on delete cascade,
  criterion_key text not null check (criterion_key ~ '^[a-z_]+\.[a-z_]+$'),
  score smallint not null check (score between 0 and 10),
  primary key (evaluation_id, criterion_key)
);

alter table public.athlete_evaluations enable row level security;
alter table public.athlete_evaluation_scores enable row level security;

-- Grava a avaliação e as notas de uma vez (tudo ou nada). p_id nulo = avaliação nova.
-- p_scores: [{"criterion_key": "saque.regularidade", "score": 7}, ...]
-- Também atualiza a posição principal do atleta quando a avaliação traz uma.
create or replace function public.save_athlete_evaluation(
  p_id uuid,
  p_athlete_id uuid,
  p_evaluated_on date,
  p_evaluator_athlete_id uuid,
  p_evaluator_name text,
  p_position text,
  p_notes text,
  p_scores jsonb
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := p_id;
begin
  if v_id is null then
    insert into public.athlete_evaluations
      (athlete_id, evaluated_on, evaluator_athlete_id, evaluator_name, position, notes)
    values
      (p_athlete_id, p_evaluated_on, p_evaluator_athlete_id, p_evaluator_name, p_position, p_notes)
    returning id into v_id;
  else
    update public.athlete_evaluations
    set evaluated_on = p_evaluated_on,
        evaluator_athlete_id = p_evaluator_athlete_id,
        evaluator_name = p_evaluator_name,
        position = p_position,
        notes = p_notes,
        updated_at = now()
    where id = v_id and athlete_id = p_athlete_id;
    if not found then
      raise exception 'Avaliação não encontrada';
    end if;
    delete from public.athlete_evaluation_scores where evaluation_id = v_id;
  end if;

  insert into public.athlete_evaluation_scores (evaluation_id, criterion_key, score)
  select v_id, s->>'criterion_key', (s->>'score')::smallint
  from jsonb_array_elements(coalesce(p_scores, '[]'::jsonb)) as s;

  if p_position is not null then
    update public.athletes set position = p_position where id = p_athlete_id;
  end if;

  return v_id;
end;
$$;

-- só o servidor (service_role) chama
revoke all on function public.save_athlete_evaluation(uuid, uuid, date, uuid, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.save_athlete_evaluation(uuid, uuid, date, uuid, text, text, text, jsonb)
  to service_role;
