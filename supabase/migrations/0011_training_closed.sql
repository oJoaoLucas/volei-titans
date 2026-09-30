-- Chamada em andamento x fechada. Ao abrir uma chamada ela fica "em andamento" (closed_at vazio): dá para
-- marcar presenças, salvar e voltar depois. Só a chamada fechada entra nos relatórios e percentuais.
-- As chamadas que já tinham presença marcada antes desta migration viram fechadas, para nada mudar nos relatórios.

alter table public.trainings add column if not exists closed_at timestamptz;

update public.trainings
set closed_at = created_at
where closed_at is null
  and id in (select training_id from public.attendance);
