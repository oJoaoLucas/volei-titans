-- Aparelhos da comissão que ativaram as notificações (Web Push).
-- RLS ligado e sem policies: só o servidor (service_role) lê e grava.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
