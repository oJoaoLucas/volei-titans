-- Quadro da equipe (Início do painel): avisos, lembretes e reuniões internos.
-- Sem data, o item fica até alguém remover. Com data (e hora, opcional), some sozinho depois dela.
-- RLS ligado e sem policies: só o servidor (service_role) acessa, como nas outras tabelas.

create table if not exists public.team_notices (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'aviso' check (kind in ('aviso', 'lembrete', 'reuniao')),
  title text not null,
  body text,
  event_date date,
  event_time time,
  created_by text,
  created_at timestamptz not null default now(),
  -- hora só faz sentido junto com a data
  constraint team_notices_time_needs_date check (event_time is null or event_date is not null)
);

create index if not exists team_notices_event_idx on public.team_notices (event_date, event_time);

alter table public.team_notices enable row level security;

-- avisa o painel em tempo real (mesma função da migration 0004, sem dados pessoais)
do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgname = 'notify_change_team_notices' and tgrelid = 'public.team_notices'::regclass
  ) then
    create trigger notify_change_team_notices
      after insert or update or delete on public.team_notices
      for each row execute function public.notify_change();
  end if;
end;
$$;
