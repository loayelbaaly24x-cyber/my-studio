-- MY STUDIO · Business modules (used by the QATFA workspace)
-- Money is numeric(14,2) with an explicit ISO currency code (default EGP).

create type public.product_status as enum ('draft', 'in_development', 'upcoming', 'active', 'discontinued');
create type public.production_status as enum ('planning', 'in_progress', 'delayed', 'completed', 'cancelled');
create type public.campaign_status as enum ('planned', 'active', 'paused', 'completed', 'cancelled');
create type public.payment_method as enum (
  'cash', 'bank_transfer', 'card', 'instapay', 'mobile_wallet', 'cash_on_delivery', 'other'
);

-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------
create table public.products (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  name          text not null check (char_length(name) between 1 and 160),
  sku           text check (sku is null or sku ~ '^[A-Za-z0-9._-]{1,40}$'),
  category      text check (char_length(category) <= 80),
  description   text,
  sizes         text[] not null default '{}',
  -- [{ "name": "Olive", "hex": "#5B6236" }]
  colors        jsonb not null default '[]'::jsonb check (jsonb_typeof(colors) = 'array'),
  cost_price    numeric(14, 2) check (cost_price is null or cost_price >= 0),
  selling_price numeric(14, 2) check (selling_price is null or selling_price >= 0),
  currency      char(3) not null default 'EGP' check (currency ~ '^[A-Z]{3}$'),
  status        public.product_status not null default 'draft',
  launch_date   date,
  notes         text,
  created_by    uuid references auth.users (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (id, workspace_id),
  unique (workspace_id, sku)
);

create index products_ws_status_idx on public.products (workspace_id, status);
create index products_ws_launch_idx on public.products (workspace_id, launch_date);
create index products_name_trgm_idx on public.products using gin (name extensions.gin_trgm_ops);

create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- production_orders
-- ---------------------------------------------------------------------------
create table public.production_orders (
  id                uuid primary key default gen_random_uuid(),
  workspace_id      uuid not null references public.workspaces (id) on delete cascade,
  product_id        uuid,
  supplier_name     text check (char_length(supplier_name) <= 160),
  supplier_contact  text check (char_length(supplier_contact) <= 160),
  quantity          integer not null check (quantity > 0),
  material          text,
  production_cost   numeric(14, 2) check (production_cost is null or production_cost >= 0),
  currency          char(3) not null default 'EGP' check (currency ~ '^[A-Z]{3}$'),
  start_date        date,
  expected_delivery date,
  actual_delivery   date,
  status            public.production_status not null default 'planning',
  notes             text,
  created_by        uuid references auth.users (id) on delete set null default auth.uid(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (id, workspace_id),
  check (expected_delivery is null or start_date is null or expected_delivery >= start_date),
  foreign key (product_id, workspace_id)
    references public.products (id, workspace_id) on delete set null (product_id)
);

create index production_orders_ws_status_idx on public.production_orders (workspace_id, status);
create index production_orders_ws_expected_idx on public.production_orders (workspace_id, expected_delivery);
create index production_orders_product_idx on public.production_orders (product_id);

create trigger production_orders_updated_at before update on public.production_orders
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- marketing_campaigns
-- ---------------------------------------------------------------------------
create table public.marketing_campaigns (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces (id) on delete cascade,
  name            text not null check (char_length(name) between 1 and 160),
  objective       text,
  target_audience text,
  platforms       public.content_platform[] not null default '{}',
  budget          numeric(14, 2) check (budget is null or budget >= 0),
  currency        char(3) not null default 'EGP' check (currency ~ '^[A-Z]{3}$'),
  start_date      date,
  end_date        date,
  status          public.campaign_status not null default 'planned',
  results         text,
  notes           text,
  created_by      uuid references auth.users (id) on delete set null default auth.uid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (id, workspace_id),
  check (end_date is null or start_date is null or end_date >= start_date)
);

create index marketing_campaigns_ws_status_idx on public.marketing_campaigns (workspace_id, status);
create index marketing_campaigns_ws_dates_idx  on public.marketing_campaigns (workspace_id, start_date);

create trigger marketing_campaigns_updated_at before update on public.marketing_campaigns
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- income and expenses (same shape, kept as two simple ledgers)
-- ---------------------------------------------------------------------------
create table public.income (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references public.workspaces (id) on delete cascade,
  title          text not null check (char_length(title) between 1 and 160),
  amount         numeric(14, 2) not null check (amount > 0),
  currency       char(3) not null default 'EGP' check (currency ~ '^[A-Z]{3}$'),
  category       text not null default 'General' check (char_length(category) between 1 and 80),
  occurred_on    date not null default current_date,
  payment_method public.payment_method not null default 'cash',
  product_id     uuid,
  campaign_id    uuid,
  notes          text,
  created_by     uuid references auth.users (id) on delete set null default auth.uid(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  foreign key (product_id, workspace_id)
    references public.products (id, workspace_id) on delete set null (product_id),
  foreign key (campaign_id, workspace_id)
    references public.marketing_campaigns (id, workspace_id) on delete set null (campaign_id)
);

create index income_ws_date_idx     on public.income (workspace_id, occurred_on desc);
create index income_ws_category_idx on public.income (workspace_id, category);

create trigger income_updated_at before update on public.income
  for each row execute function public.set_updated_at();

create table public.expenses (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references public.workspaces (id) on delete cascade,
  title          text not null check (char_length(title) between 1 and 160),
  amount         numeric(14, 2) not null check (amount > 0),
  currency       char(3) not null default 'EGP' check (currency ~ '^[A-Z]{3}$'),
  category       text not null default 'General' check (char_length(category) between 1 and 80),
  occurred_on    date not null default current_date,
  payment_method public.payment_method not null default 'cash',
  product_id     uuid,
  campaign_id    uuid,
  notes          text,
  created_by     uuid references auth.users (id) on delete set null default auth.uid(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  foreign key (product_id, workspace_id)
    references public.products (id, workspace_id) on delete set null (product_id),
  foreign key (campaign_id, workspace_id)
    references public.marketing_campaigns (id, workspace_id) on delete set null (campaign_id)
);

create index expenses_ws_date_idx     on public.expenses (workspace_id, occurred_on desc);
create index expenses_ws_category_idx on public.expenses (workspace_id, category);

create trigger expenses_updated_at before update on public.expenses
  for each row execute function public.set_updated_at();
