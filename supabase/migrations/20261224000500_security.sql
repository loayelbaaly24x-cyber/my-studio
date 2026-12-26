-- MY STUDIO · Row Level Security and Storage policies
-- Access is granted through workspace membership, never through client-side
-- checks. anon gets nothing.

-- ---------------------------------------------------------------------------
-- Base tables
-- ---------------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.workspaces        enable row level security;
alter table public.workspace_members enable row level security;
alter table public.brand_settings    enable row level security;
alter table public.activity_log      enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "workspaces: members read" on public.workspaces
  for select to authenticated using (public.can_read_workspace(id));
create policy "workspaces: owner updates" on public.workspaces
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "members: members read" on public.workspace_members
  for select to authenticated using (public.can_read_workspace(workspace_id));

create policy "brand: members read" on public.brand_settings
  for select to authenticated using (public.can_read_workspace(workspace_id));
create policy "brand: editors update" on public.brand_settings
  for update to authenticated
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));

create policy "activity: members read" on public.activity_log
  for select to authenticated using (public.can_read_workspace(workspace_id));

-- Users may not change who owns a workspace or move it to another kind
create or replace function public.workspaces_guard()
returns trigger
language plpgsql
as $$
begin
  if new.owner_id <> old.owner_id or new.kind <> old.kind then
    raise exception 'owner_id and kind cannot be changed';
  end if;
  return new;
end;
$$;

create trigger workspaces_guard before update on public.workspaces
  for each row execute function public.workspaces_guard();

-- ---------------------------------------------------------------------------
-- Workspace-scoped data tables: read for members, write for owner/editor
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'content_items', 'scripts', 'portfolio_items', 'content_analytics',
    'products', 'production_orders', 'marketing_campaigns', 'income', 'expenses',
    'tasks', 'calendar_events', 'assets'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "%s: members read" on public.%I for select to authenticated
         using (public.can_read_workspace(workspace_id))', t, t);
    execute format(
      'create policy "%s: editors insert" on public.%I for insert to authenticated
         with check (public.can_write_workspace(workspace_id))', t, t);
    execute format(
      'create policy "%s: editors update" on public.%I for update to authenticated
         using (public.can_write_workspace(workspace_id))
         with check (public.can_write_workspace(workspace_id))', t, t);
    execute format(
      'create policy "%s: editors delete" on public.%I for delete to authenticated
         using (public.can_write_workspace(workspace_id))', t, t);
  end loop;
end;
$$;

-- No anonymous access to anything in public
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on functions from anon;

-- activity_log is trigger-written only
revoke insert, update, delete on public.activity_log from authenticated;

-- ---------------------------------------------------------------------------
-- Storage: private bucket, objects stored under {workspace_id}/...
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'studio-assets', 'studio-assets', false, 52428800,
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'image/heic', 'image/avif',
    'video/mp4', 'video/quicktime', 'video/webm',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain', 'text/csv',
    'application/zip'
  ]
)
on conflict (id) do nothing;

create or replace function public.storage_workspace_id(object_name text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
declare first_segment text := split_part(object_name, '/', 1);
begin
  return first_segment::uuid;
exception when invalid_text_representation then
  return null;
end;
$$;

grant execute on function public.storage_workspace_id(text) to authenticated;

create policy "studio-assets: members read" on storage.objects
  for select to authenticated
  using (bucket_id = 'studio-assets' and public.can_read_workspace(public.storage_workspace_id(name)));

create policy "studio-assets: editors upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'studio-assets' and public.can_write_workspace(public.storage_workspace_id(name)));

create policy "studio-assets: editors update" on storage.objects
  for update to authenticated
  using (bucket_id = 'studio-assets' and public.can_write_workspace(public.storage_workspace_id(name)))
  with check (bucket_id = 'studio-assets' and public.can_write_workspace(public.storage_workspace_id(name)));

create policy "studio-assets: editors delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'studio-assets' and public.can_write_workspace(public.storage_workspace_id(name)));
