-- MY STUDIO · Content engine (shared by Personal Brand and QATFA)
-- Cross-table links use composite foreign keys (id, workspace_id) so a record
-- can only ever point at a record in the same workspace.

create type public.content_type as enum (
  'reel', 'tiktok', 'youtube_short', 'youtube_video', 'photo', 'carousel', 'story', 'advertisement'
);

create type public.content_platform as enum (
  'instagram', 'tiktok', 'youtube', 'facebook', 'snapchat', 'x', 'linkedin', 'website', 'other'
);

create type public.content_status as enum (
  'idea', 'script', 'pre_production', 'filming', 'editing', 'review', 'approved', 'published'
);

create type public.priority_level as enum ('low', 'medium', 'high', 'urgent');

create type public.delivery_status as enum ('not_started', 'in_progress', 'delivered');

create type public.portfolio_category as enum (
  'fashion', 'lifestyle', 'commercial', 'ugc', 'product_modeling', 'personal_photography'
);

-- ---------------------------------------------------------------------------
-- content_items
-- ---------------------------------------------------------------------------
create table public.content_items (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references public.workspaces (id) on delete cascade,
  title            text not null check (char_length(title) between 1 and 200),
  description      text,
  content_type     public.content_type not null default 'reel',
  platforms        public.content_platform[] not null default '{}',
  objective        text,
  target_audience  text,
  hook             text,
  script           text,
  reference_links  text[] not null default '{}',
  shot_list        text,
  filming_date     date,
  editing_deadline date,
  publish_date     date,
  status           public.content_status not null default 'idea',
  priority         public.priority_level not null default 'medium',
  final_video_url  text check (final_video_url is null or final_video_url ~* '^https?://'),
  notes            text,
  -- production tracking
  location         text,
  equipment        text[] not null default '{}',
  -- [{ "label": "Book studio", "done": false }]
  prep_checklist   jsonb not null default '[]'::jsonb check (jsonb_typeof(prep_checklist) = 'array'),
  delivery_status  public.delivery_status not null default 'not_started',
  delivered_at     timestamptz,
  published_at     timestamptz,
  board_position   double precision not null default 0,
  created_by       uuid references auth.users (id) on delete set null default auth.uid(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (id, workspace_id)
);

create index content_items_ws_status_idx   on public.content_items (workspace_id, status);
create index content_items_ws_publish_idx  on public.content_items (workspace_id, publish_date);
create index content_items_ws_filming_idx  on public.content_items (workspace_id, filming_date);
create index content_items_ws_editing_idx  on public.content_items (workspace_id, editing_deadline);
create index content_items_title_trgm_idx  on public.content_items using gin (title extensions.gin_trgm_ops);

create trigger content_items_updated_at before update on public.content_items
  for each row execute function public.set_updated_at();

-- Stamp published_at when an item first reaches 'published'
create or replace function public.content_items_publish_stamp()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at = now();
  elsif new.status <> 'published' then
    new.published_at = null;
  end if;
  return new;
end;
$$;

create trigger content_items_publish_stamp before insert or update of status on public.content_items
  for each row execute function public.content_items_publish_stamp();

-- ---------------------------------------------------------------------------
-- scripts (optionally linked to a content item in the same workspace)
-- ---------------------------------------------------------------------------
create table public.scripts (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces (id) on delete cascade,
  content_item_id uuid,
  title           text not null check (char_length(title) between 1 and 200),
  introduction    text,
  hook            text,
  main_content    text,
  ending_cta      text,
  editing_notes   text,
  "references"    text,
  created_by      uuid references auth.users (id) on delete set null default auth.uid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  foreign key (content_item_id, workspace_id)
    references public.content_items (id, workspace_id) on delete set null (content_item_id)
);

create index scripts_ws_idx      on public.scripts (workspace_id, updated_at desc);
create index scripts_content_idx on public.scripts (content_item_id);

create trigger scripts_updated_at before update on public.scripts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- portfolio_items (Model Portfolio projects; media lives in assets)
-- ---------------------------------------------------------------------------
create table public.portfolio_items (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references public.workspaces (id) on delete cascade,
  title          text not null check (char_length(title) between 1 and 200),
  category       public.portfolio_category not null,
  description    text,
  client_name    text,
  shoot_date     date,
  tags           text[] not null default '{}',
  external_links text[] not null default '{}',
  is_featured    boolean not null default false,
  created_by     uuid references auth.users (id) on delete set null default auth.uid(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (id, workspace_id)
);

create index portfolio_items_ws_cat_idx on public.portfolio_items (workspace_id, category);
create index portfolio_items_tags_idx   on public.portfolio_items using gin (tags);

create trigger portfolio_items_updated_at before update on public.portfolio_items
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- content_analytics (manual entry; no automatic platform integration)
-- ---------------------------------------------------------------------------
create table public.content_analytics (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces (id) on delete cascade,
  content_item_id uuid not null,
  platform        public.content_platform not null,
  recorded_on     date not null default current_date,
  views           bigint not null default 0 check (views >= 0),
  likes           bigint not null default 0 check (likes >= 0),
  comments        bigint not null default 0 check (comments >= 0),
  shares          bigint not null default 0 check (shares >= 0),
  saves           bigint not null default 0 check (saves >= 0),
  reach           bigint not null default 0 check (reach >= 0),
  engagement_rate numeric(6, 2) check (engagement_rate is null or engagement_rate between 0 and 1000),
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  foreign key (content_item_id, workspace_id)
    references public.content_items (id, workspace_id) on delete cascade,
  unique (content_item_id, platform, recorded_on)
);

create index content_analytics_ws_date_idx on public.content_analytics (workspace_id, recorded_on desc);

create trigger content_analytics_updated_at before update on public.content_analytics
  for each row execute function public.set_updated_at();
