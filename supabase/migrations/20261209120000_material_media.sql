-- Fotos e vídeos (links do YouTube) de cada item da página /materiais, em ordem.
-- item_key = "<grupo>/<nome do item>", ex.: "concreto-liso/Off-white".
create table if not exists public.material_media (
  item_key text primary key,
  media jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.material_media enable row level security;

drop policy if exists "Material media is public" on public.material_media;
create policy "Material media is public" on public.material_media
  for select to anon, authenticated
  using (true);

drop policy if exists "Admins manage material media" on public.material_media;
create policy "Admins manage material media" on public.material_media
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));
