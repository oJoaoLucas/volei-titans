-- Parentesco (opcional) do contato de emergência: pai, mãe, cônjuge etc.
alter table public.athletes add column if not exists emergency_relationship text;
