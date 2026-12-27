-- Notifications: in-app list + phone push reminders.
--
-- * public.notifications      one row per reminder, per owner (deduplicated by ref_key)
-- * public.push_subscriptions  browser/phone push endpoints the owner turned on
-- * private.settings           site URL + dispatch secret (never exposed through the API)
--
-- public.generate_notifications() scans dates (shoots, deliveries, deadlines,
-- publishing, tasks, events) and inserts reminders. public.dispatch_push() posts
-- each new reminder to the site's /api/push route with pg_net, which sends the
-- actual Web Push. pg_cron runs both every 15 minutes.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- ---------------------------------------------------------------------------
-- private settings (not in an exposed schema)
-- ---------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.settings (
  key   text primary key,
  value text not null
);
revoke all on private.settings from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  kind        text not null check (char_length(kind) between 1 and 40),
  title       text not null check (char_length(title) between 1 and 200),
  body        text check (char_length(body) <= 500),
  url         text check (url is null or (url ~ '^/' and char_length(url) <= 300)),
  ref_key     text not null check (char_length(ref_key) <= 200),
  read_at     timestamptz,
  pushed_at   timestamptz,
  created_at  timestamptz not null default now(),
  unique (user_id, ref_key)
);

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_unpushed_idx on public.notifications (created_at) where pushed_at is null and read_at is null;

alter table public.notifications enable row level security;
revoke all on public.notifications from anon;
revoke insert, update on public.notifications from authenticated;
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy "notifications: read own" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "notifications: mark own read" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "notifications: delete own" on public.notifications
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- push subscriptions
-- ---------------------------------------------------------------------------
create table public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint    text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh      text not null check (char_length(p256dh) between 20 and 200),
  auth        text not null check (char_length(auth) between 8 and 100),
  user_agent  text check (char_length(user_agent) <= 300),
  created_at  timestamptz not null default now()
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

create policy "push: read own" on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
create policy "push: add own" on public.push_subscriptions
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "push: update own" on public.push_subscriptions
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "push: remove own" on public.push_subscriptions
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- generator
-- ---------------------------------------------------------------------------
create or replace function public.generate_notifications(p_user uuid default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  p        record;
  r        record;
  v_now    timestamp;
  v_today  date;
  v_tom    date;
  v_hour   int;
  v_added  int := 0;
  n        int;
  c_shoot  int;
  c_tasks  int;
  c_late   int;
  c_pub    int;
  c_due    int;
  parts    text[];
begin
  for p in
    select pr.id, coalesce(nullif(pr.timezone, ''), 'Africa/Cairo') as tz
    from public.profiles pr
    where p_user is null or pr.id = p_user
  loop
    begin
      v_now := now() at time zone p.tz;
    exception when others then
      v_now := now() at time zone 'Africa/Cairo';
    end;
    v_today := v_now::date;
    v_tom   := v_today + 1;
    v_hour  := extract(hour from v_now)::int;

    -- Morning summary (08:00–11:59 local)
    if v_hour between 8 and 11 then
      select count(*) into c_shoot from (
        select c.id from public.content_items c join public.workspaces w on w.id = c.workspace_id
          where w.owner_id = p.id and c.filming_date = v_today and c.status not in ('published')
        union all
        select d.id from public.client_deals d join public.workspaces w on w.id = d.workspace_id
          where w.owner_id = p.id and d.shoot_date = v_today and d.status <> 'cancelled'
      ) s;
      select count(*) into c_tasks from public.tasks t join public.workspaces w on w.id = t.workspace_id
        where w.owner_id = p.id and t.due_date = v_today and t.status <> 'done';
      select count(*) into c_late from public.tasks t join public.workspaces w on w.id = t.workspace_id
        where w.owner_id = p.id and t.due_date < v_today and t.status <> 'done';
      select count(*) into c_pub from public.content_items c join public.workspaces w on w.id = c.workspace_id
        where w.owner_id = p.id and c.publish_date = v_today and c.status <> 'published';
      select count(*) into c_due from public.client_deals d join public.workspaces w on w.id = d.workspace_id
        where w.owner_id = p.id and d.deadline = v_today and d.status not in ('delivered', 'completed', 'cancelled');

      parts := array[]::text[];
      if c_shoot > 0 then parts := parts || (c_shoot || ' تصوير'); end if;
      if c_pub   > 0 then parts := parts || (c_pub   || ' نشر'); end if;
      if c_due   > 0 then parts := parts || (c_due   || ' تسليم لعميل'); end if;
      if c_tasks > 0 then parts := parts || (c_tasks || case when c_tasks = 1 then ' مهمة' else ' مهام' end); end if;
      if c_late  > 0 then parts := parts || (c_late || case when c_late = 1 then ' مهمة متأخرة' else ' مهام متأخرة' end); end if;

      if array_length(parts, 1) > 0 then
        insert into public.notifications (user_id, kind, title, body, url, ref_key)
        values (p.id, 'digest', 'صباح الخير ☀️ ده يومك', 'النهاردة: ' || array_to_string(parts, ' · '), '/dashboard', 'digest:' || v_today)
        on conflict (user_id, ref_key) do nothing;
        get diagnostics n = row_count; v_added := v_added + n;
      end if;
    end if;

    -- Publishing today (from 08:00)
    if v_hour >= 8 then
      for r in
        select c.id, c.title, w.kind from public.content_items c join public.workspaces w on w.id = c.workspace_id
        where w.owner_id = p.id and c.publish_date = v_today and c.status <> 'published'
      loop
        insert into public.notifications (user_id, kind, title, body, url, ref_key)
        values (p.id, 'publish', 'النهاردة ميعاد نشر', r.title,
                case when r.kind = 'qatfa' then '/qatfa/content' else '/personal-brand/content' end || '?open=' || r.id,
                'publish:' || r.id || ':' || v_today)
        on conflict (user_id, ref_key) do nothing;
        get diagnostics n = row_count; v_added := v_added + n;
      end loop;
    end if;

    -- Tomorrow reminders (from 19:00)
    if v_hour >= 19 then
      for r in
        select 'film' as k, c.id, c.title as name, w.kind,
               'بكرة تصوير 🎬' as head
          from public.content_items c join public.workspaces w on w.id = c.workspace_id
          where w.owner_id = p.id and c.filming_date = v_tom and c.status in ('idea', 'script', 'pre_production', 'filming')
        union all
        select 'edit', c.id, c.title, w.kind, 'بكرة آخر ميعاد للمونتاج ✂️'
          from public.content_items c join public.workspaces w on w.id = c.workspace_id
          where w.owner_id = p.id and c.editing_deadline = v_tom and c.status not in ('approved', 'published')
        union all
        select 'deal-shoot', d.id, d.name, w.kind, 'بكرة تصوير لعميل 🤝'
          from public.client_deals d join public.workspaces w on w.id = d.workspace_id
          where w.owner_id = p.id and d.shoot_date = v_tom and d.status not in ('delivered', 'completed', 'cancelled')
        union all
        select 'deal-due', d.id, d.name, w.kind, 'بكرة آخر ميعاد تسليم لعميل 📦'
          from public.client_deals d join public.workspaces w on w.id = d.workspace_id
          where w.owner_id = p.id and d.deadline = v_tom and d.status not in ('delivered', 'completed', 'cancelled')
        union all
        select 'task-due', t.id, t.title, w.kind, 'مهمة ميعادها بكرة ✅'
          from public.tasks t join public.workspaces w on w.id = t.workspace_id
          where w.owner_id = p.id and t.due_date = v_tom and t.status <> 'done'
        union all
        select 'order-due', o.id, coalesce(pr.name, o.supplier_name, 'أمر تصنيع'), w.kind, 'بكرة استلام أمر تصنيع 🧵'
          from public.production_orders o join public.workspaces w on w.id = o.workspace_id
          left join public.products pr on pr.id = o.product_id
          where w.owner_id = p.id and o.expected_delivery = v_tom and o.status not in ('completed', 'cancelled')
        union all
        select 'launch', pr.id, pr.name, w.kind, 'بكرة إطلاق منتج 🚀'
          from public.products pr join public.workspaces w on w.id = pr.workspace_id
          where w.owner_id = p.id and pr.launch_date = v_tom and pr.status not in ('active', 'discontinued')
      loop
        insert into public.notifications (user_id, kind, title, body, url, ref_key)
        values (p.id, r.k, r.head, r.name,
                case r.k
                  when 'film' then case when r.kind = 'qatfa' then '/qatfa/content' else '/personal-brand/content' end || '?open=' || r.id
                  when 'edit' then case when r.kind = 'qatfa' then '/qatfa/content' else '/personal-brand/content' end || '?open=' || r.id
                  when 'deal-shoot' then '/personal-brand/clients?open=' || r.id
                  when 'deal-due' then '/personal-brand/clients?open=' || r.id
                  when 'task-due' then '/tasks?open=' || r.id
                  when 'order-due' then '/qatfa/production?open=' || r.id
                  else '/qatfa/products?open=' || r.id
                end,
                r.k || ':' || r.id || ':' || v_tom)
        on conflict (user_id, ref_key) do nothing;
        get diagnostics n = row_count; v_added := v_added + n;
      end loop;
    end if;

    -- Overdue (once per item and due date, from 09:00)
    if v_hour >= 9 then
      for r in
        select 'task-late' as k, t.id, t.title as name, t.due_date as d, '/tasks?open=' || t.id as url, 'مهمة متأخرة ⚠️' as head
          from public.tasks t join public.workspaces w on w.id = t.workspace_id
          where w.owner_id = p.id and t.due_date < v_today and t.due_date >= v_today - 14 and t.status <> 'done'
        union all
        select 'deal-late', d.id, d.name, d.deadline, '/personal-brand/clients?open=' || d.id, 'تسليم عميل اتأخر ⚠️'
          from public.client_deals d join public.workspaces w on w.id = d.workspace_id
          where w.owner_id = p.id and d.deadline < v_today and d.deadline >= v_today - 14
            and d.status not in ('delivered', 'completed', 'cancelled')
      loop
        insert into public.notifications (user_id, kind, title, body, url, ref_key)
        values (p.id, r.k, r.head, r.name, r.url, r.k || ':' || r.id || ':' || r.d)
        on conflict (user_id, ref_key) do nothing;
        get diagnostics n = row_count; v_added := v_added + n;
      end loop;
    end if;

    -- Calendar events starting within the next 75 minutes
    for r in
      select e.id, e.title, e.starts_at from public.calendar_events e join public.workspaces w on w.id = e.workspace_id
      where w.owner_id = p.id and not e.all_day
        and e.starts_at > now() and e.starts_at <= now() + interval '75 minutes'
    loop
      insert into public.notifications (user_id, kind, title, body, url, ref_key)
      values (p.id, 'event', 'ميعاد قرب ⏰',
              r.title || ' · الساعة ' || to_char(r.starts_at at time zone p.tz, 'HH24:MI'),
              '/calendar', 'event:' || r.id || ':' || r.starts_at)
      on conflict (user_id, ref_key) do nothing;
      get diagnostics n = row_count; v_added := v_added + n;
    end loop;
  end loop;

  -- keep the table small
  delete from public.notifications where created_at < now() - interval '60 days';

  return v_added;
end;
$$;

revoke execute on function public.generate_notifications(uuid) from public, anon, authenticated;

-- Signed-in owner: refresh own reminders, return unread count (used by the bell).
create or replace function public.refresh_my_notifications()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  c   int;
begin
  if uid is null then
    return 0;
  end if;
  perform public.generate_notifications(uid);
  select count(*) into c from public.notifications where user_id = uid and read_at is null;
  return c;
end;
$$;

revoke execute on function public.refresh_my_notifications() from public, anon;
grant execute on function public.refresh_my_notifications() to authenticated;

-- ---------------------------------------------------------------------------
-- push dispatch (pg_net → site /api/push)
-- ---------------------------------------------------------------------------
create or replace function public.dispatch_push()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url    text;
  v_secret text;
  r        record;
  sent     int := 0;
begin
  select value into v_url from private.settings where key = 'site_url';
  select value into v_secret from private.settings where key = 'push_secret';
  if v_url is null or v_secret is null then
    return 0; -- push not configured yet; in-app notifications still work
  end if;

  for r in
    select n.id, n.title, n.body, n.url, n.kind, s.endpoint, s.p256dh, s.auth
    from public.notifications n
    join public.push_subscriptions s on s.user_id = n.user_id
    where n.pushed_at is null and n.read_at is null and n.created_at > now() - interval '1 day'
    order by n.created_at
    limit 200
  loop
    perform net.http_post(
      url := rtrim(v_url, '/') || '/api/push',
      body := jsonb_build_object(
        'subscription', jsonb_build_object('endpoint', r.endpoint, 'keys', jsonb_build_object('p256dh', r.p256dh, 'auth', r.auth)),
        'notification', jsonb_build_object('title', r.title, 'body', coalesce(r.body, ''), 'url', coalesce(r.url, '/dashboard'), 'tag', r.kind || ':' || r.id)
      ),
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
      timeout_milliseconds := 8000
    );
    sent := sent + 1;
  end loop;

  update public.notifications set pushed_at = now()
  where pushed_at is null and read_at is null and created_at > now() - interval '1 day'
    and user_id in (select user_id from public.push_subscriptions);

  return sent;
end;
$$;

revoke execute on function public.dispatch_push() from public, anon, authenticated;

-- Called by /api/push when a phone unsubscribed (404/410). Needs the dispatch secret.
create or replace function public.drop_push_subscription(p_endpoint text, p_secret text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret text;
begin
  select value into v_secret from private.settings where key = 'push_secret';
  if v_secret is null or p_secret is distinct from v_secret then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
end;
$$;

revoke execute on function public.drop_push_subscription(text, text) from public;
grant execute on function public.drop_push_subscription(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- schedule
-- ---------------------------------------------------------------------------
do $$
begin
  perform cron.unschedule(jobid) from cron.job where jobname = 'studio-notifications';
  perform cron.schedule('studio-notifications', '*/15 * * * *',
    'select public.generate_notifications(); select public.dispatch_push();');
end;
$$;
