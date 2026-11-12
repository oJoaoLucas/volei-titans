-- Área do atleta (Fase 1 do Ciclo 360°): login por CPF + senha.
-- A comissão gera uma senha provisória (vale 72 h, uso único) e manda no WhatsApp; no 1º acesso o atleta
-- é obrigado a criar a própria. Só hashes bcrypt ficam aqui; nenhuma senha em texto.
-- session_version: aumenta quando a comissão gera senha nova, derrubando as sessões abertas do atleta.
-- RLS ligado e sem policies: só o servidor (service_role) acessa, como nas outras tabelas.

create table if not exists public.athlete_logins (
  athlete_id uuid primary key references public.athletes(id) on delete cascade,
  password_hash text,
  temp_password_hash text,
  temp_created_at timestamptz,
  temp_expires_at timestamptz,
  must_change boolean not null default true,
  session_version integer not null default 0,
  last_login_at timestamptz,
  password_changed_at timestamptz,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- provisória sempre com validade
  constraint athlete_logins_temp_needs_expiry check (temp_password_hash is null or temp_expires_at is not null)
);

alter table public.athlete_logins enable row level security;

-- avisa o painel em tempo real (mesma função da migration 0004, sem dados pessoais)
do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgname = 'notify_change_athlete_logins' and tgrelid = 'public.athlete_logins'::regclass
  ) then
    create trigger notify_change_athlete_logins
      after insert or update or delete on public.athlete_logins
      for each row execute function public.notify_change();
  end if;
end;
$$;
