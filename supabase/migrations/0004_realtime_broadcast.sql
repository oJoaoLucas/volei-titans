-- Avisos em tempo real: toda mudança nas tabelas publica um broadcast do Supabase Realtime
-- para o site se atualizar sozinho (ex.: nova inscrição aparece no painel sem recarregar).
--
-- SEGURANÇA: o RLS continua ligado e sem policies, então o navegador (chave anon) NÃO lê nenhuma
-- tabela. O aviso carrega só {tabela, operação} (e o status quando é atleta novo), nunca dados
-- pessoais. O canal "admin-changes" avisa de tudo; "public-changes" só de turmas (para o
-- formulário público de inscrição).

create or replace function public.notify_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  payload jsonb := jsonb_build_object('table', tg_table_name, 'op', tg_op);
begin
  if tg_table_name = 'athletes' and tg_op = 'INSERT' then
    payload := payload || jsonb_build_object('status', new.status);
  end if;

  perform realtime.send(payload, 'change', 'admin-changes', false);

  if tg_table_name = 'categories' then
    perform realtime.send(payload, 'change', 'public-changes', false);
  end if;

  return null;
end;
$$;

revoke all on function public.notify_change() from public, anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['athletes', 'athlete_categories', 'categories', 'trainings', 'attendance', 'monthly_fees', 'settings', 'audit_log']
  loop
    if not exists (
      select 1 from pg_trigger
      where tgname = 'notify_change_' || t and tgrelid = ('public.' || t)::regclass
    ) then
      execute format(
        'create trigger %I after insert or update or delete on public.%I for each row execute function public.notify_change()',
        'notify_change_' || t, t
      );
    end if;
  end loop;
end;
$$;
