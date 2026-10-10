-- Site público (voleititansararas.com.br): galeria de fotos e posts do Instagram escolhidos no painel.
-- RLS ligado e sem policies: só o servidor (service_role) lê e escreve, como nas outras tabelas.
-- A landing lê pelo servidor; nada de policy de SELECT para anon.

create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  caption text,
  -- etiquetas do filtro da galeria
  tags text[] not null default '{}'
    check (tags <@ array['feminino', 'masculino', 'jogos', 'treinos']::text[]),
  taken_on date,
  -- escondida = some do site, mas continua no painel
  published boolean not null default true,
  -- destaque = entra no mosaico da página inicial
  featured boolean not null default false,
  created_by text,
  created_at timestamptz not null default now()
);

create index if not exists gallery_photos_list_idx
  on public.gallery_photos (published, taken_on desc nulls last, created_at desc);

alter table public.gallery_photos enable row level security;

create table if not exists public.instagram_posts (
  id uuid primary key default gen_random_uuid(),
  -- código do post (instagram.com/p/<shortcode>/ ou /reel/<shortcode>/)
  shortcode text not null unique check (shortcode ~ '^[A-Za-z0-9_-]{5,40}$'),
  kind text not null default 'p' check (kind in ('p', 'reel')),
  position integer not null default 0,
  created_by text,
  created_at timestamptz not null default now()
);

alter table public.instagram_posts enable row level security;

-- Bucket público só com as fotos do site (nada de dado de atleta aqui).
-- Leitura pela URL pública; envio e exclusão só pelo servidor (sem policies em storage.objects).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-gallery', 'site-gallery', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;
