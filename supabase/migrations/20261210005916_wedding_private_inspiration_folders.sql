-- Additive only. Validate on a separate staging project before production.
create table public.wedding_private_inspiration_folders (
  space_id uuid not null references public.wedding_spaces(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  constraint wedding_private_folder_name_valid check (
    char_length(name) between 1 and 80 and name = btrim(name)
    and name !~ '[[:cntrl:]]'
  ),
  primary key (space_id, owner_id, name)
);
create index wedding_private_folders_owner_idx on public.wedding_private_inspiration_folders(owner_id);

alter table public.wedding_private_inspiration_folders enable row level security;
revoke all on public.wedding_private_inspiration_folders from public, anon, authenticated;
grant select on public.wedding_private_inspiration_folders to authenticated;
grant insert (space_id, owner_id, name) on public.wedding_private_inspiration_folders to authenticated;

create policy wedding_private_folders_read on public.wedding_private_inspiration_folders
for select to authenticated using (
  owner_id = (select auth.uid()) and exists (
    select 1 from public.wedding_spaces as s
    where s.id = wedding_private_inspiration_folders.space_id
      and (s.owner_id = (select auth.uid()) or s.partner_id = (select auth.uid()))
  )
);

create policy wedding_private_folders_insert on public.wedding_private_inspiration_folders
for insert to authenticated with check (
  owner_id = (select auth.uid()) and exists (
    select 1 from public.wedding_spaces as s
    where s.id = wedding_private_inspiration_folders.space_id
      and (s.owner_id = (select auth.uid()) or s.partner_id = (select auth.uid()))
  )
);
