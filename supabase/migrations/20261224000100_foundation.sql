-- MY STUDIO · Foundation
-- Profiles, workspaces, membership, shared helpers and the sign-up bootstrap.
-- Every workspace-scoped table in later migrations references workspaces(id)
-- and is protected by the access helpers defined here.

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.workspace_kind as enum ('personal_brand', 'qatfa');
create type public.workspace_role as enum ('owner', 'editor', 'viewer');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user
-- ---------------------------------------------------------------------------
create table public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  full_name        text check (char_length(full_name) <= 120),
  display_title    text check (char_length(display_title) <= 160),
  avatar_path      text,
  default_currency char(3) not null default 'EGP' check (default_currency ~ '^[A-Z]{3}$'),
  timezone         text not null default 'Africa/Cairo',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- workspaces: Personal Brand and QATFA, owned by a user
-- ---------------------------------------------------------------------------
create table public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users (id) on delete cascade,
  kind        public.workspace_kind not null,
  name        text not null check (char_length(name) between 1 and 80),
  description text check (char_length(description) <= 500),
  currency    char(3) not null default 'EGP' check (currency ~ '^[A-Z]{3}$'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (owner_id, kind)
);

create index workspaces_owner_idx on public.workspaces (owner_id);

create trigger workspaces_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- workspace_members: who can reach a workspace. Single user today; the owner
-- is a member with role 'owner'. Team members later get 'editor' / 'viewer'.
-- ---------------------------------------------------------------------------
create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  role         public.workspace_role not null default 'viewer',
  created_at   timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index workspace_members_user_idx on public.workspace_members (user_id);

-- Access checks used by every RLS policy. SECURITY DEFINER so policies on
-- workspace_members itself do not recurse.
create or replace function public.can_read_workspace(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.can_write_workspace(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws
      and m.user_id = (select auth.uid())
      and m.role in ('owner', 'editor')
  );
$$;

revoke all on function public.can_read_workspace(uuid) from public, anon;
revoke all on function public.can_write_workspace(uuid) from public, anon;
grant execute on function public.can_read_workspace(uuid) to authenticated;
grant execute on function public.can_write_workspace(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- brand_settings: one identity record per workspace
-- ---------------------------------------------------------------------------
create table public.brand_settings (
  id                uuid primary key default gen_random_uuid(),
  workspace_id      uuid not null unique references public.workspaces (id) on delete cascade,
  brand_name        text check (char_length(brand_name) <= 120),
  brand_name_alt    text check (char_length(brand_name_alt) <= 120),
  tagline           text check (char_length(tagline) <= 240),
  -- [{ "name": "Espresso", "hex": "#3B2A20" }]
  colors            jsonb not null default '[]'::jsonb check (jsonb_typeof(colors) = 'array'),
  -- [{ "role": "Headings", "family": "Cairo", "weight": "700" }]
  typography        jsonb not null default '[]'::jsonb check (jsonb_typeof(typography) = 'array'),
  guidelines        text,
  notes             text,
  -- [{ "label": "...", "url": "https://..." }]
  reference_links   jsonb not null default '[]'::jsonb check (jsonb_typeof(reference_links) = 'array'),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create trigger brand_settings_updated_at before update on public.brand_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Bootstrap: a new auth user gets a profile, both workspaces, owner
-- membership and an empty brand record per workspace. Fresh, empty data.
-- ---------------------------------------------------------------------------
create or replace function public.bootstrap_user(uid uuid, uname text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ws_personal uuid;
  ws_qatfa    uuid;
begin
  insert into public.profiles (id, full_name)
  values (uid, nullif(uname, ''))
  on conflict (id) do nothing;

  insert into public.workspaces (owner_id, kind, name, description)
  values (uid, 'personal_brand', 'Personal Brand', 'Videography, editing, content and modeling')
  on conflict (owner_id, kind) do nothing;

  insert into public.workspaces (owner_id, kind, name, description)
  values (uid, 'qatfa', 'QATFA', 'قطفة · Clothing and fashion brand')
  on conflict (owner_id, kind) do nothing;

  select id into ws_personal from public.workspaces where owner_id = uid and kind = 'personal_brand';
  select id into ws_qatfa    from public.workspaces where owner_id = uid and kind = 'qatfa';

  insert into public.workspace_members (workspace_id, user_id, role)
  values (ws_personal, uid, 'owner'), (ws_qatfa, uid, 'owner')
  on conflict do nothing;

  insert into public.brand_settings (workspace_id, brand_name)
  values (ws_personal, nullif(uname, '')), (ws_qatfa, 'QATFA')
  on conflict (workspace_id) do nothing;
end;
$$;

revoke all on function public.bootstrap_user(uuid, text) from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.bootstrap_user(new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users that already existed before this migration
do $$
declare r record;
begin
  for r in select id, raw_user_meta_data from auth.users loop
    perform public.bootstrap_user(r.id, coalesce(r.raw_user_meta_data ->> 'full_name', ''));
  end loop;
end;
$$;
