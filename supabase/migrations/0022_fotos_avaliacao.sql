-- Fotos de evolução (Fase 5 do Ciclo 360°): 3 fotos de postura por avaliação (frente, perfil, costas) e a
-- foto do toque na régua (opcional). Arquivos num bucket privado; só a comissão e, quando a avaliação é
-- liberada, o próprio atleta veem (links que expiram). Só com a autorização de imagem para uso interno.
-- Vídeos ficam no Drive do time (link na avaliação), não aqui.
-- RLS ligado e sem policies: só o servidor (service_role) acessa, como nas outras tabelas.

create table if not exists public.assessment_photos (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  kind text not null check (kind in ('frente', 'perfil', 'costas', 'regua')),
  storage_path text not null unique,
  uploaded_by text not null,
  created_at timestamptz not null default now(),
  unique (assessment_id, kind)
);
create index if not exists assessment_photos_assessment_idx on public.assessment_photos (assessment_id);
alter table public.assessment_photos enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('assessment-photos', 'assessment-photos', false, 3145728, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'notify_change_assessment_photos' and tgrelid = 'public.assessment_photos'::regclass) then
    create trigger notify_change_assessment_photos after insert or update or delete on public.assessment_photos
      for each row execute function public.notify_change();
  end if;
end;
$$;
