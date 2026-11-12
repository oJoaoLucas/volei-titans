-- 0028: derrubar as sessões do painel quando uma senha vaza (pedido do João em 12/11/2026).
-- Para cada papel (admin, comissao, financeiro), o instante a partir do qual vale entrar.
-- Sessão aberta antes disso deixa de valer e a pessoa precisa entrar de novo.
alter table public.settings
  add column if not exists sessions_valid_after jsonb not null default '{}'::jsonb;
