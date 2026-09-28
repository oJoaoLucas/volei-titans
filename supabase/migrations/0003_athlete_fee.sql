-- Valor e dia de vencimento da mensalidade de cada atleta (null = usa o padrão de settings).
alter table public.athletes add column if not exists fee_amount numeric(10,2);
alter table public.athletes add column if not exists fee_due_day smallint check (fee_due_day between 1 and 28);
