-- Atleta pode estar em mais de uma turma (many-to-many) + turmas reais do Titans.
-- Migration não destrutiva: nada é apagado. A coluna antiga athletes.category_id
-- continua existindo, mas o app não usa mais (os vínculos passam a viver em athlete_categories).

create table if not exists public.athlete_categories (
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (athlete_id, category_id)
);

create index if not exists athlete_categories_category_idx on public.athlete_categories (category_id);

alter table public.athlete_categories enable row level security;

-- copia o vínculo antigo (1 turma por atleta) para a nova tabela
insert into public.athlete_categories (athlete_id, category_id)
select id, category_id from public.athletes where category_id is not null
on conflict do nothing;

insert into public.categories (name, training_days) values
  ('30+ Feminino — Seg/Qua', '{1,3}'),
  ('30+ Feminino — Sexta', '{5}'),
  ('30+ Masculino — Qua/Qui', '{3,4}'),
  ('30+ Masculino — Sexta', '{5}'),
  ('18+ Feminino — Sábado', '{6}'),
  ('18+ Masculino — Sábado', '{6}'),
  ('Comissão Técnica', '{}');
