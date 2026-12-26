-- MY STUDIO · Client deals (Personal Brand)
-- Paid work, gifted products and collaborations: who the client/page is, what was
-- agreed and paid, how many videos/photos/stories are owed, and when to shoot and deliver.

create type public.deal_type as enum ('paid', 'gift', 'paid_and_gift', 'free');
create type public.deal_status as enum ('new', 'confirmed', 'in_progress', 'delivered', 'completed', 'cancelled');

create table public.client_deals (
  id             uuid primary key default gen_random_uuid(),
  workspace_id   uuid not null references public.workspaces (id) on delete cascade,
  -- client or page name, e.g. "@perfume.cairo"
  name           text not null check (char_length(name) between 1 and 160),
  -- what the job is, e.g. "Winter collection reel"
  title          text check (char_length(title) <= 200),
  contact        text check (char_length(contact) <= 200),
  deal_type      public.deal_type not null default 'paid',
  amount         numeric(14, 2) check (amount is null or amount >= 0),
  amount_paid    numeric(14, 2) not null default 0 check (amount_paid >= 0),
  currency       char(3) not null default 'EGP' check (currency ~ '^[A-Z]{3}$'),
  gift_details   text check (char_length(gift_details) <= 1000),
  videos_count   integer not null default 0 check (videos_count between 0 and 1000),
  photos_count   integer not null default 0 check (photos_count between 0 and 1000),
  stories_count  integer not null default 0 check (stories_count between 0 and 1000),
  platforms      public.content_platform[] not null default '{}',
  shoot_date     date,
  deadline       date,
  status         public.deal_status not null default 'new',
  brief          text,
  notes          text,
  created_by     uuid references auth.users (id) on delete set null default auth.uid(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (id, workspace_id),
  check (deadline is null or shoot_date is null or deadline >= shoot_date)
);

create index client_deals_ws_status_idx on public.client_deals (workspace_id, status);
create index client_deals_ws_shoot_idx on public.client_deals (workspace_id, shoot_date);
create index client_deals_ws_deadline_idx on public.client_deals (workspace_id, deadline);

create trigger client_deals_updated_at before update on public.client_deals
  for each row execute function public.set_updated_at();

-- Client deals belong to the Personal Brand workspace only (checked in the database too).
create or replace function public.client_deals_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.workspaces w where w.id = new.workspace_id and w.kind = 'personal_brand') then
    raise exception 'client deals belong to the Personal Brand workspace' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger client_deals_guard before insert or update of workspace_id on public.client_deals
  for each row execute function public.client_deals_guard();

alter table public.client_deals enable row level security;

create policy "client_deals: members read" on public.client_deals for select to authenticated
  using (public.can_read_workspace(workspace_id));
create policy "client_deals: editors insert" on public.client_deals for insert to authenticated
  with check (public.can_write_workspace(workspace_id));
create policy "client_deals: editors update" on public.client_deals for update to authenticated
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));
create policy "client_deals: editors delete" on public.client_deals for delete to authenticated
  using (public.can_write_workspace(workspace_id));

revoke all on public.client_deals from anon;

create trigger client_deals_activity after insert or update or delete on public.client_deals
  for each row execute function public.log_activity();
