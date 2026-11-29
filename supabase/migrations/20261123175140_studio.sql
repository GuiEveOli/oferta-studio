begin;

create table public.studio_teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0)
);
create table public.studio_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  team_id uuid not null references public.studio_teams(id),
  role text not null check (role in ('admin','editor')),
  brands text[] not null default array['superkoch','komprao']
    check (cardinality(brands) > 0 and brands <@ array['superkoch','komprao'] and array_position(brands,null) is null)
);
create table public.studio_archived_backgrounds (
  object_path text primary key,
  archived_at timestamptz not null default now()
);
alter table public.studio_teams enable row level security;
alter table public.studio_members enable row level security;
alter table public.studio_archived_backgrounds enable row level security;
revoke all on public.studio_teams, public.studio_members, public.studio_archived_backgrounds from public, anon, authenticated;
grant select on public.studio_members, public.studio_archived_backgrounds to authenticated;
grant insert (object_path) on public.studio_archived_backgrounds to authenticated;
create policy "Read own membership" on public.studio_members
  for select to authenticated using (user_id = (select auth.uid()));

-- The authorized team and brand are part of every object key.
create function public.studio_can_access(path text, admin_only boolean default false)
returns boolean language sql stable security invoker set search_path = '' as $$
  select exists (
    select 1 from public.studio_members m
    where m.user_id = (select auth.uid())
      and m.team_id::text = split_part(path,'/',1)
      and split_part(path,'/',2) = any(m.brands)
      and (not admin_only or m.role = 'admin')
  )
$$;
revoke all on function public.studio_can_access(text,boolean) from public;
grant execute on function public.studio_can_access(text,boolean) to authenticated;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('studio-backgrounds','studio-backgrounds',false,15728640,
        array['image/png','image/jpeg','image/webp','image/avif']);

create policy "Read team backgrounds" on storage.objects for select to authenticated
  using (bucket_id = 'studio-backgrounds' and public.studio_can_access(name));
create policy "Add team backgrounds" on storage.objects for insert to authenticated
  with check (bucket_id = 'studio-backgrounds' and public.studio_can_access(name)
    and name ~ '^[a-f0-9-]{36}/(superkoch|komprao)/(site|paid)/[a-z0-9_-]{1,50}/[a-z0-9_-]{1,50}/[a-f0-9-]{36}\.(png|jpg|webp|avif)$'
    and not (split_part(name,'/',2) = 'komprao' and split_part(name,'/',3) = 'paid'));
create policy "Read archive markers" on public.studio_archived_backgrounds
  for select to authenticated using (public.studio_can_access(object_path));
create policy "Admins archive team backgrounds" on public.studio_archived_backgrounds
  for insert to authenticated with check (public.studio_can_access(object_path,true)
    and exists(select 1 from storage.objects o where o.bucket_id = 'studio-backgrounds' and o.name = object_path));

-- Invoker rights preserve the storage and archive RLS rules for every query.
create view public.studio_backgrounds with (security_invoker = true) as
  select o.name as path, left(coalesce(nullif(o.user_metadata->>'title',''),'Fundo'),120) as title,
    left(coalesce(o.user_metadata->>'theme',''),80) as theme, o.created_at,
    split_part(o.name,'/',2) as brand, split_part(o.name,'/',3) as workspace,
    split_part(o.name,'/',4) as format, split_part(o.name,'/',5) as pack
  from storage.objects o
  where o.bucket_id = 'studio-backgrounds' and public.studio_can_access(o.name)
    and not exists(select 1 from public.studio_archived_backgrounds a where a.object_path = o.name);
revoke all on public.studio_backgrounds from public, anon, authenticated;
grant select on public.studio_backgrounds to authenticated;
commit;
