-- Agenda do time (painel): amistosos, jogos e eventos, dentro e fora de Araras.
-- Só a comissão vê (não aparece no site). Data é obrigatória; hora é opcional.
-- RLS ligado e sem policies: só o servidor (service_role) acessa, como nas outras tabelas.

create table if not exists public.team_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 80),
  event_date date not null,
  event_time time,
  -- nome do lugar ou endereço (ex.: Ginásio Municipal, Rua X, 100)
  location text not null check (char_length(location) between 2 and 160),
  -- cidade separada para destacar quando o evento é fora de Araras
  city text not null default 'Araras' check (char_length(city) between 2 and 60),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists team_events_date_idx on public.team_events (event_date, event_time);

alter table public.team_events enable row level security;

-- avisa o painel em tempo real (mesma função da migration 0004, sem dados pessoais)
do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgname = 'notify_change_team_events' and tgrelid = 'public.team_events'::regclass
  ) then
    create trigger notify_change_team_events
      after insert or update or delete on public.team_events
      for each row execute function public.notify_change();
  end if;
end;
$$;
