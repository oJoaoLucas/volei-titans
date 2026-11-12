-- 0027: outras entradas de dinheiro (rifa, evento, doação, venda, premiação...), pedido do João em 12/11/2026.
-- Tudo que entra no caixa e não é mensalidade nem patrocínio. Entra na prestação de contas do mês.
-- Só admin e financeiro acessam (pelo servidor; RLS ligado e sem policy, como o resto do sistema).

create table if not exists public.other_incomes (
  id uuid primary key default gen_random_uuid(),
  received_on date not null,
  description text not null check (char_length(description) between 2 and 200),
  source text check (source is null or char_length(source) <= 120),
  amount numeric(10, 2) not null check (amount > 0),
  category text not null default 'outros'
    check (category in ('rifa', 'evento', 'doacao', 'venda', 'premiacao', 'outros')),
  payment_method text check (payment_method in ('pix', 'dinheiro', 'cartao', 'transferencia', 'boleto', 'outro')),
  receipt_path text check (receipt_path is null or char_length(receipt_path) <= 300),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_by text,
  -- anti-duplicidade: toque duplo ou rede ruim reenviam o mesmo id e o banco ignora a segunda gravação
  client_request_id uuid unique,
  created_at timestamptz not null default now()
);
create index if not exists other_incomes_date_idx on public.other_incomes (received_on desc);

alter table public.other_incomes enable row level security;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'notify_change_other_incomes' and tgrelid = 'public.other_incomes'::regclass) then
    create trigger notify_change_other_incomes after insert or update or delete on public.other_incomes
      for each row execute function public.notify_change();
  end if;
end;
$$;
