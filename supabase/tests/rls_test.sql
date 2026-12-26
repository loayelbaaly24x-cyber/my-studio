-- MY STUDIO · Database security and integrity checks
-- Run against a LOCAL database only (it creates and removes two test users):
--   psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 -f supabase/tests/rls_test.sql
-- Everything runs inside a transaction that is rolled back at the end.

begin;

-- Two users. The auth trigger bootstraps their profiles and workspaces.
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'a@test.local', '{"full_name":"User A"}', now(), now()),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'b@test.local', '{"full_name":"User B"}', now(), now());

create temp table ids as
select
  (select id from public.workspaces where owner_id = '00000000-0000-4000-8000-00000000000a' and kind = 'personal_brand') as a_pb,
  (select id from public.workspaces where owner_id = '00000000-0000-4000-8000-00000000000a' and kind = 'qatfa')          as a_q,
  (select id from public.workspaces where owner_id = '00000000-0000-4000-8000-00000000000b' and kind = 'qatfa')          as b_q,
  (select id from public.workspaces where owner_id = '00000000-0000-4000-8000-00000000000b' and kind = 'personal_brand') as b_pb;
grant select on ids to authenticated, anon;

do $$
begin
  assert (select count(*) from public.workspaces where owner_id = '00000000-0000-4000-8000-00000000000a') = 2, 'bootstrap: 2 workspaces';
  assert (select count(*) from public.profiles where id = '00000000-0000-4000-8000-00000000000a') = 1, 'bootstrap: profile';
  assert (select count(*) from public.brand_settings b join public.workspaces w on w.id = b.workspace_id
          where w.owner_id = '00000000-0000-4000-8000-00000000000a') = 2, 'bootstrap: brand settings';
  assert (select count(*) from public.content_items) = 0, 'fresh: no content';
  raise notice 'PASS bootstrap creates profile, 2 workspaces, brand settings, no data';
end $$;

-- ---------------------------------------------------------------- as user A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

do $$
declare
  a_pb uuid := (select ids.a_pb from ids);
  a_q  uuid := (select ids.a_q from ids);
  b_q  uuid := (select ids.b_q from ids);
  c1   uuid;
  p1   uuid;
  n    int;
begin
  assert (select count(*) from public.workspaces) = 2, 'A sees only own 2 workspaces';
  assert (select count(*) from public.profiles) = 1, 'A sees only own profile';

  insert into public.content_items (workspace_id, title, status) values (a_pb, 'Intro reel', 'idea') returning id into c1;
  insert into public.products (workspace_id, name, sku, cost_price, selling_price) values (a_q, 'Linen shirt', 'QT-001', 350.50, 899.99) returning id into p1;
  insert into public.income (workspace_id, title, amount, occurred_on) values (a_q, 'First order', 899.99, current_date);
  insert into public.expenses (workspace_id, title, amount, occurred_on) values (a_q, 'Fabric', 1200.10, current_date);
  insert into public.tasks (workspace_id, title, status) values (a_pb, 'Edit intro', 'done');
  raise notice 'PASS A can create records in own workspaces';

  assert (select completed_at is not null from public.tasks where title = 'Edit intro'), 'task completed_at stamped';
  update public.content_items set status = 'published' where id = c1;
  assert (select published_at is not null from public.content_items where id = c1), 'published_at stamped';
  raise notice 'PASS completion and publish timestamps';

  assert (select sum(amount) from public.income) = 899.99, 'decimal precision kept';
  raise notice 'PASS money stored as exact decimals';

  assert (select count(*) from public.activity_log) >= 5, 'activity logged';
  raise notice 'PASS activity log written by triggers (% rows)', (select count(*) from public.activity_log);

  -- Cannot write into B's workspace
  begin
    insert into public.products (workspace_id, name) values (b_q, 'Intruder');
    raise exception 'FAIL: A inserted into B workspace';
  exception when insufficient_privilege then
    raise notice 'PASS A cannot insert into another user''s workspace';
  end;

  -- Cannot move own record into B's workspace
  begin
    update public.content_items set workspace_id = b_q where id = c1;
    raise exception 'FAIL: A moved a record into B workspace';
  exception when insufficient_privilege then
    raise notice 'PASS A cannot move a record into another user''s workspace';
  end;

  -- Cannot link Personal Brand content to a QATFA task (cross-workspace FK)
  begin
    insert into public.tasks (workspace_id, title, content_item_id) values (a_q, 'Mixed link', c1);
    raise exception 'FAIL: cross-workspace link accepted';
  exception when foreign_key_violation then
    raise notice 'PASS Personal Brand and QATFA records cannot be cross-linked';
  end;

  -- Cannot write activity log directly
  begin
    insert into public.activity_log (workspace_id, entity_type, entity_id, action, summary)
    values (a_pb, 'x', gen_random_uuid(), 'created', 'fake');
    raise exception 'FAIL: direct activity insert allowed';
  exception when insufficient_privilege then
    raise notice 'PASS activity log cannot be forged by the client';
  end;

  -- Cannot change workspace ownership
  begin
    update public.workspaces set owner_id = '00000000-0000-4000-8000-00000000000b' where id = a_pb;
    raise exception 'FAIL: ownership changed';
  exception when insufficient_privilege or raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
    raise notice 'PASS workspace ownership cannot be transferred by the client';
  end;

  -- Asset file paths must sit in the asset's own workspace folder
  begin
    insert into public.assets (workspace_id, name, kind, storage_path) values (a_pb, 'x.png', 'image', b_q::text || '/x.png');
    raise exception 'FAIL: foreign storage path accepted';
  exception when check_violation then
    raise notice 'PASS asset storage path is bound to its workspace';
  end;

  -- Client deals live in Personal Brand only, and only in own workspace
  insert into public.client_deals (workspace_id, name, amount, amount_paid, videos_count, photos_count)
    values (a_pb, '@perfume.cairo', 5000, 2000.50, 2, 10);
  assert (select amount - amount_paid from public.client_deals where name = '@perfume.cairo') = 2999.50, 'deal balance exact';
  begin
    insert into public.client_deals (workspace_id, name) values (a_q, 'Wrong workspace');
    raise exception 'FAIL: client deal accepted in QATFA';
  exception when check_violation then
    raise notice 'PASS client deals are limited to the Personal Brand workspace';
  end;
  begin
    insert into public.client_deals (workspace_id, name) values ((select ids.b_pb from ids), 'Intruder');
    raise exception 'FAIL: A inserted a deal into B workspace';
  exception when insufficient_privilege then
    raise notice 'PASS A cannot add client deals to another user''s workspace';
  end;

  -- Storage policy: A can create objects only in own workspace folders
  assert public.can_write_workspace(public.storage_workspace_id(a_pb::text || '/file.png')), 'storage own folder writable';
  assert not public.can_write_workspace(public.storage_workspace_id(b_q::text || '/file.png')), 'storage other folder blocked';
  assert public.storage_workspace_id('not-a-uuid/file.png') is null, 'bad folder name yields null';
  raise notice 'PASS storage folder ownership checks';
end $$;

-- ---------------------------------------------------------------- as user B
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);

do $$
declare n int;
begin
  assert (select count(*) from public.content_items) = 0, 'B cannot read A content';
  assert (select count(*) from public.products) = 0, 'B cannot read A products';
  assert (select count(*) from public.income) = 0, 'B cannot read A income';
  assert (select count(*) from public.activity_log) = 0, 'B cannot read A activity';
  assert (select count(*) from public.client_deals) = 0, 'B cannot read A client deals';
  update public.products set name = 'Hacked' where sku = 'QT-001';
  get diagnostics n = row_count;
  assert n = 0, 'B cannot update A products';
  delete from public.content_items;
  get diagnostics n = row_count;
  assert n = 0, 'B cannot delete A content';
  raise notice 'PASS user B cannot read, update or delete user A data';
end $$;

-- ---------------------------------------------------------------- anonymous
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
begin
  begin
    perform count(*) from public.content_items;
    raise exception 'FAIL: anon could query content';
  exception when insufficient_privilege then
    raise notice 'PASS anonymous visitors have no table access';
  end;
end $$;

-- ---------------------------------------------------------------- cascade
reset role;
do $$
begin
  delete from auth.users where id = '00000000-0000-4000-8000-00000000000a';
  assert (select count(*) from public.workspaces where owner_id = '00000000-0000-4000-8000-00000000000a') = 0, 'cascade workspaces';
  assert (select count(*) from public.products where sku = 'QT-001') = 0, 'cascade products';
  raise notice 'PASS deleting a user removes their workspaces and data cleanly';
end $$;

rollback;
