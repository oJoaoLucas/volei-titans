-- 0026: travas de integridade achadas na revisão de 11/11/2026 (nenhuma muda dado existente).

-- 1) no máximo uma avaliação em andamento por atleta (toque duplo em "Nova avaliação" criava duas)
create unique index if not exists assessments_one_draft
  on public.assessments (athlete_id) where status = 'rascunho';

-- 2) mensalidade paga sempre com a data do pagamento (a prestação de contas soma pelo paid_at)
alter table public.monthly_fees drop constraint if exists monthly_fees_paid_has_date;
alter table public.monthly_fees
  add constraint monthly_fees_paid_has_date check (status <> 'pago' or paid_at is not null);

-- 3) chaves estrangeiras sem índice (deixam lento apagar atleta/turma quando as tabelas crescerem)
create index if not exists medical_certificates_screening_idx on public.medical_certificates (screening_id);
create index if not exists assessment_opinions_category_idx on public.assessment_opinions (suggested_category_id);

-- 4) índice que nunca é usado (status só tem 2 valores)
drop index if exists public.monthly_fees_status_idx;
