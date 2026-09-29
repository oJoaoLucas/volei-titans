-- Pedidos de aula experimental feitos pelo link público (/inscricao).
-- Só guarda o mínimo para a equipe entrar em contato: nome, WhatsApp e turmas de interesse.
-- RLS ligado e sem policies: só o servidor (service_role) acessa, como nas outras tabelas.

create table if not exists public.trial_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  category_ids uuid[] not null default '{}',
  status text not null default 'novo' check (status in ('novo', 'agendada', 'compareceu', 'desistiu')),
  scheduled_date date,
  admin_note text,
  consent_contact_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists trial_requests_status_idx on public.trial_requests (status, created_at desc);

alter table public.trial_requests enable row level security;

-- avisa o painel em tempo real (mesma função da migration 0004, sem dados pessoais)
do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgname = 'notify_change_trial_requests' and tgrelid = 'public.trial_requests'::regclass
  ) then
    create trigger notify_change_trial_requests
      after insert or update or delete on public.trial_requests
      for each row execute function public.notify_change();
  end if;
end;
$$;
