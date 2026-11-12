-- Anamnese 360° (Fase 3 do Ciclo 360°). O atleta responde na área dele, em etapas, com rascunho salvo
-- sozinho; a comissão revisa. As perguntas ficam no código com versão (form_version); as respostas em jsonb,
-- então mudar uma pergunta não quebra as respostas antigas.
-- Um rascunho por atleta no máximo; cada envio vira uma linha (histórico para as reavaliações).
-- RLS ligado e sem policies: só o servidor (service_role) acessa, como nas outras tabelas.

create table if not exists public.anamnesis_responses (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  form_version text not null,
  kind text not null default 'completa' check (kind in ('completa', 'resumida')),
  answers jsonb not null default '{}'::jsonb,
  status text not null default 'rascunho' check (status in ('rascunho', 'enviada')),
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by text,
  review_notes text check (review_notes is null or char_length(review_notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint anamnesis_submitted_has_date check (status = 'rascunho' or submitted_at is not null)
);

create index if not exists anamnesis_athlete_idx on public.anamnesis_responses (athlete_id, submitted_at desc nulls first);
create unique index if not exists anamnesis_one_draft on public.anamnesis_responses (athlete_id) where status = 'rascunho';

alter table public.anamnesis_responses enable row level security;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'notify_change_anamnesis_responses' and tgrelid = 'public.anamnesis_responses'::regclass) then
    create trigger notify_change_anamnesis_responses after insert or update or delete on public.anamnesis_responses
      for each row execute function public.notify_change();
  end if;
end;
$$;
