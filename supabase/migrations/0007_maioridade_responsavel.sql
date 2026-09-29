-- Declaração de maioridade e dados do responsável (para atletas menores de 18 anos).
alter table public.athletes
  add column if not exists adult_declared_at timestamptz,
  add column if not exists guardian_name text,
  add column if not exists guardian_cpf text,
  add column if not exists guardian_rg text,
  add column if not exists guardian_phone text;
