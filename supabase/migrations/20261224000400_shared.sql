-- MY STUDIO · Shared modules: tasks, calendar, assets, activity log

create type public.task_status as enum ('todo', 'in_progress', 'blocked', 'done');
create type public.event_type as enum ('filming', 'editing_deadline', 'publishing', 'production', 'meeting', 'general_task');
create type public.asset_kind as enum ('image', 'video', 'pdf', 'document', 'link');
create type public.asset_collection as enum ('general', 'logo', 'visual_reference', 'product_image', 'portfolio');

-- ---------------------------------------------------------------------------
-- tasks
-- ---------------------------------------------------------------------------
create table public.tasks (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces (id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 200),
  description     text,
  content_item_id uuid,
  priority        public.priority_level not null default 'medium',
  status          public.task_status not null default 'todo',
  start_date      date,
  due_date        date,
  completed_at    timestamptz,
  created_by      uuid references auth.users (id) on delete set null default auth.uid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (due_date is null or start_date is null or due_date >= start_date),
  foreign key (content_item_id, workspace_id)
    references public.content_items (id, workspace_id) on delete set null (content_item_id)
);

create index tasks_ws_status_idx on public.tasks (workspace_id, status);
create index tasks_ws_due_idx    on public.tasks (workspace_id, due_date);
create index tasks_content_idx   on public.tasks (content_item_id);

create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

create or replace function public.tasks_completion_stamp()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'done' and new.completed_at is null then
    new.completed_at = now();
  elsif new.status <> 'done' then
    new.completed_at = null;
  end if;
  return new;
end;
$$;

create trigger tasks_completion_stamp before insert or update of status on public.tasks
  for each row execute function public.tasks_completion_stamp();

-- ---------------------------------------------------------------------------
-- calendar_events
-- ---------------------------------------------------------------------------
create table public.calendar_events (
  id                  uuid primary key default gen_random_uuid(),
  workspace_id        uuid not null references public.workspaces (id) on delete cascade,
  title               text not null check (char_length(title) between 1 and 200),
  description         text,
  event_type          public.event_type not null default 'general_task',
  starts_at           timestamptz not null,
  ends_at             timestamptz,
  all_day             boolean not null default false,
  location            text,
  content_item_id     uuid,
  production_order_id uuid,
  created_by          uuid references auth.users (id) on delete set null default auth.uid(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at),
  foreign key (content_item_id, workspace_id)
    references public.content_items (id, workspace_id) on delete set null (content_item_id),
  foreign key (production_order_id, workspace_id)
    references public.production_orders (id, workspace_id) on delete set null (production_order_id)
);

create index calendar_events_ws_start_idx on public.calendar_events (workspace_id, starts_at);
create index calendar_events_type_idx     on public.calendar_events (workspace_id, event_type);

create trigger calendar_events_updated_at before update on public.calendar_events
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- assets: metadata only. Files live in the private Storage bucket
-- "studio-assets" under {workspace_id}/...; links use external_url.
-- ---------------------------------------------------------------------------
create table public.assets (
  id                uuid primary key default gen_random_uuid(),
  workspace_id      uuid not null references public.workspaces (id) on delete cascade,
  name              text not null check (char_length(name) between 1 and 200),
  kind              public.asset_kind not null,
  collection        public.asset_collection not null default 'general',
  storage_path      text unique,
  external_url      text check (external_url is null or external_url ~* '^https?://'),
  mime_type         text,
  size_bytes        bigint check (size_bytes is null or size_bytes >= 0),
  tags              text[] not null default '{}',
  description       text,
  content_item_id   uuid,
  product_id        uuid,
  portfolio_item_id uuid,
  created_by        uuid references auth.users (id) on delete set null default auth.uid(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  -- a file asset has a storage path inside its own workspace folder; a link has a URL
  check (
    (kind = 'link' and external_url is not null and storage_path is null)
    or (kind <> 'link' and storage_path is not null and storage_path like workspace_id::text || '/%')
  ),
  foreign key (content_item_id, workspace_id)
    references public.content_items (id, workspace_id) on delete set null (content_item_id),
  foreign key (product_id, workspace_id)
    references public.products (id, workspace_id) on delete set null (product_id),
  foreign key (portfolio_item_id, workspace_id)
    references public.portfolio_items (id, workspace_id) on delete cascade
);

create index assets_ws_kind_idx       on public.assets (workspace_id, kind);
create index assets_ws_collection_idx on public.assets (workspace_id, collection);
create index assets_tags_idx          on public.assets using gin (tags);
create index assets_product_idx       on public.assets (product_id);
create index assets_portfolio_idx     on public.assets (portfolio_item_id);
create index assets_content_idx       on public.assets (content_item_id);

create trigger assets_updated_at before update on public.assets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- activity_log: written only by triggers, read by the dashboards
-- ---------------------------------------------------------------------------
create table public.activity_log (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  actor_id     uuid references auth.users (id) on delete set null,
  entity_type  text not null,
  entity_id    uuid not null,
  action       text not null check (action in ('created', 'updated', 'status_changed', 'deleted')),
  summary      text not null,
  detail       jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index activity_log_ws_created_idx on public.activity_log (workspace_id, created_at desc);
create index activity_log_entity_idx     on public.activity_log (entity_id, created_at desc);

create or replace function public.log_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec      jsonb;
  old_rec  jsonb;
  ws       uuid;
  label    text;
  act      text;
  info     jsonb := '{}'::jsonb;
begin
  if tg_op = 'DELETE' then
    rec := to_jsonb(old);
  else
    rec := to_jsonb(new);
  end if;
  ws := (rec ->> 'workspace_id')::uuid;

  -- Skip when the whole workspace is being removed (cascade)
  if not exists (select 1 from public.workspaces w where w.id = ws) then
    return null;
  end if;

  label := coalesce(
    rec ->> 'title',
    rec ->> 'name',
    case when tg_table_name = 'production_orders'
      then concat_ws(' · ', nullif(rec ->> 'supplier_name', ''), (rec ->> 'quantity') || ' pcs')
    end,
    'Untitled'
  );

  if tg_op = 'INSERT' then
    act := 'created';
  elsif tg_op = 'DELETE' then
    act := 'deleted';
  else
    old_rec := to_jsonb(old);
    if (rec ->> 'status') is distinct from (old_rec ->> 'status') then
      act := 'status_changed';
      info := jsonb_build_object('from', old_rec ->> 'status', 'to', rec ->> 'status');
    else
      act := 'updated';
      -- collapse bursts of edits (e.g. autosave) into one entry per 10 minutes
      if exists (
        select 1 from public.activity_log a
        where a.entity_id = (rec ->> 'id')::uuid
          and a.action in ('updated', 'created')
          and a.created_at > now() - interval '10 minutes'
      ) then
        return null;
      end if;
    end if;
  end if;

  insert into public.activity_log (workspace_id, actor_id, entity_type, entity_id, action, summary, detail)
  values (ws, auth.uid(), tg_table_name, (rec ->> 'id')::uuid, act, left(label, 200), info);

  return null;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'content_items', 'scripts', 'portfolio_items', 'products', 'production_orders',
    'marketing_campaigns', 'income', 'expenses', 'tasks', 'calendar_events', 'assets'
  ] loop
    execute format(
      'create trigger %I after insert or update or delete on public.%I
         for each row execute function public.log_activity()',
      t || '_activity', t
    );
  end loop;
end;
$$;
