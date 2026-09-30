-- Técnico (opcional) de cada chamada: aponta para um atleta cadastrado (por enquanto, o pessoal da
-- turma "Comissão Técnica"). Se o técnico for excluído, a chamada continua e o campo fica vazio.

alter table public.trainings
  add column if not exists coach_athlete_id uuid references public.athletes(id) on delete set null;

create index if not exists trainings_coach_idx on public.trainings (coach_athlete_id);
