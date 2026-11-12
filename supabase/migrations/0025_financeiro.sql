-- 0025: módulo financeiro (pedido do financeiro do time em 10/11/2026).
-- Gastos lançados na hora pelo celular, patrocinadores (com logo) e seus pagamentos, e comprovante
-- anexado nas mensalidades. Tudo para a prestação de contas do mês. Só admin e financeiro acessam
-- (pelo servidor; RLS ligado e sem policy, como o resto do sistema).

-- patrocinadores
create table if not exists public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  logo_path text check (logo_path is null or char_length(logo_path) <= 300),
  contact_name text check (contact_name is null or char_length(contact_name) <= 120),
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 30),
  notes text check (notes is null or char_length(notes) <= 1000),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- pagamentos dos patrocinadores (entrada de dinheiro)
create table if not exists public.sponsor_payments (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid not null references public.sponsors(id) on delete cascade,
  paid_on date not null,
  amount numeric(10, 2) not null check (amount > 0),
  payment_method text check (payment_method in ('pix', 'dinheiro', 'cartao', 'transferencia', 'boleto', 'outro')),
  receipt_path text check (receipt_path is null or char_length(receipt_path) <= 300),
  notes text check (notes is null or char_length(notes) <= 500),
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists sponsor_payments_date_idx on public.sponsor_payments (paid_on desc);
create index if not exists sponsor_payments_sponsor_idx on public.sponsor_payments (sponsor_id);

-- gastos (saída de dinheiro)
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null,
  description text not null check (char_length(description) between 2 and 200),
  place text check (place is null or char_length(place) <= 120),
  amount numeric(10, 2) not null check (amount > 0),
  category text not null default 'outros'
    check (category in ('material', 'quadra', 'arbitragem', 'transporte', 'uniforme', 'alimentacao', 'taxas', 'outros')),
  payment_method text check (payment_method in ('pix', 'dinheiro', 'cartao', 'transferencia', 'boleto', 'outro')),
  receipt_path text check (receipt_path is null or char_length(receipt_path) <= 300),
  notes text check (notes is null or char_length(notes) <= 500),
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists expenses_date_idx on public.expenses (spent_on desc);

-- anti-duplicidade (ideia do Moedin): o celular gera um id por lançamento; toque duplo ou rede ruim
-- reenviam o mesmo id e o banco ignora a segunda gravação
alter table public.expenses add column if not exists client_request_id uuid unique;
alter table public.sponsor_payments add column if not exists client_request_id uuid unique;

-- comprovante do pagamento da mensalidade (ex.: print do Pix)
alter table public.monthly_fees
  add column if not exists receipt_path text check (receipt_path is null or char_length(receipt_path) <= 300);

do $$
declare t text;
begin
  foreach t in array array['sponsors', 'sponsor_payments', 'expenses']
  loop
    execute format('alter table public.%I enable row level security', t);
    if not exists (select 1 from pg_trigger where tgname = 'notify_change_' || t and tgrelid = ('public.' || t)::regclass) then
      execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.notify_change()', 'notify_change_' || t, t);
    end if;
  end loop;
end;
$$;

-- arquivos do financeiro: comprovantes e logos dos patrocinadores (privado, link temporário)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('finance-docs', 'finance-docs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;
