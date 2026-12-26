-- OPTIONAL DEVELOPMENT DATA — LOCAL ONLY. Never run this on the production project.
-- Fills a local account with a few records so the dashboard can be reviewed.
-- Usage: psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v email=owner@mystudio.local -f supabase/dev/optional-sample-data.sql
-- Remove afterwards with: supabase db reset

select set_config('request.jwt.claims',
  json_build_object('sub', (select id from auth.users where email = :'email'), 'role', 'authenticated')::text, false);
set role authenticated;

insert into content_items (workspace_id, title, content_type, status, filming_date, publish_date)
select (select id from workspaces where kind = 'personal_brand'), t, 'reel', s::content_status,
       (current_date + f)::date, (current_date + p)::date
from (values
  ('Behind the camera: intro reel', 'filming', 2, 6),
  ('Before / after colour grade', 'editing', null, 4),
  ('One look, three styles', 'script', 5, 10),
  ('Product ad test shoot', 'idea', 9, 14),
  ('Cinematic city reel', 'published', null, null)) v(t, s, f, p);

insert into content_items (workspace_id, title, content_type, status, filming_date, publish_date)
select id, 'QATFA launch teaser', 'advertisement', 'pre_production', current_date + 3, current_date + 12
from workspaces where kind = 'qatfa';

insert into products (workspace_id, name, sku, status, cost_price, selling_price)
select id, 'Olive overshirt', 'QT-001', 'active', 420, 1150 from workspaces where kind = 'qatfa';
insert into production_orders (workspace_id, quantity, status, supplier_name)
select id, 60, 'in_progress', 'Cairo workshop' from workspaces where kind = 'qatfa';
insert into income (workspace_id, title, amount) select id, 'First drop orders', 6900.50 from workspaces where kind = 'qatfa';
insert into expenses (workspace_id, title, amount) select id, 'Fabric', 2400 from workspaces where kind = 'qatfa';
insert into tasks (workspace_id, title, status, due_date)
select id, 'Send rough cut', 'todo', current_date - 1 from workspaces where kind = 'personal_brand';
insert into tasks (workspace_id, title, status) select id, 'Book studio', 'done' from workspaces where kind = 'personal_brand';
update content_items set status = 'review' where title = 'Before / after colour grade';
-- More sample rows for the Phase 2 to 5 screens (still local-only demo data).
insert into products (workspace_id, name, sku, status, category, cost_price, selling_price, sizes, colors, launch_date)
select id, n, k, st::product_status, c, cp, sp, '{S,M,L,XL}', cl::jsonb, (current_date + ld)::date
from workspaces, (values
  ('Espresso heavy tee', 'QT-002', 'upcoming', 'T-shirts', 210, 650, '[{"name":"Espresso","hex":"#3B2A20"},{"name":"Bone","hex":"#E9E2D3"}]', 21),
  ('Bone linen trousers', 'QT-003', 'in_development', 'Trousers', 380, 990, '[{"name":"Bone","hex":"#E9E2D3"}]', 50)) v(n, k, st, c, cp, sp, cl, ld)
where kind = 'qatfa';
update products set category = 'Shirts', colors = '[{"name":"Olive","hex":"#5B5F3A"}]', sizes = '{M,L,XL}' where sku = 'QT-001';
update production_orders set product_id = (select id from products where sku = 'QT-001'), production_cost = 25200,
  material = 'Cotton twill', expected_delivery = current_date + 6, start_date = current_date - 10;
insert into production_orders (workspace_id, product_id, quantity, status, supplier_name, production_cost, expected_delivery)
select id, (select id from products where sku = 'QT-002'), 100, 'planning', 'Mahalla knit house', 21000, current_date + 18
from workspaces where kind = 'qatfa';

insert into marketing_campaigns (workspace_id, name, objective, status, platforms, budget, start_date, end_date)
select id, n, o, st::campaign_status, pl::content_platform[], b, (current_date + sd)::date, (current_date + ed)::date
from workspaces, (values
  ('New Every Month: January drop', 'Sell out the first 100 tees', 'planned', '{instagram,tiktok}', 8000, 14, 28),
  ('Overshirt teaser ads', 'Build the waiting list before launch', 'active', '{instagram}', 3000, -5, 9)) v(n, o, st, pl, b, sd, ed)
where kind = 'qatfa';

insert into income (workspace_id, title, amount, category, occurred_on, payment_method)
select id, t, a, c, (date_trunc('month', current_date) - (m || ' months')::interval + interval '9 days')::date, pm::payment_method
from workspaces, (values
  ('Instagram orders', 4200.00, 'Product sales', 1, 'instapay'),
  ('Pop-up market', 3150.75, 'Product sales', 2, 'cash'),
  ('Wholesale sample', 1800.00, 'Wholesale', 3, 'bank_transfer')) v(t, a, c, m, pm)
where kind = 'qatfa';
insert into expenses (workspace_id, title, amount, category, occurred_on, campaign_id)
select id, t, a, c, (date_trunc('month', current_date) - (m || ' months')::interval + interval '4 days')::date,
       case when c = 'Ads' then (select id from marketing_campaigns where name = 'Overshirt teaser ads') end
from workspaces, (values
  ('Meta ads', 1250.00, 'Ads', 0, 0),
  ('Labels and packaging', 900.00, 'Packaging', 0, 0),
  ('Sample sewing', 1600.00, 'Manufacturing', 1, 0),
  ('Photo shoot', 1200.00, 'Content production', 2, 0)) v(t, a, c, m, z)
where kind = 'qatfa';
update expenses set category = 'Materials' where title = 'Fabric';

update content_items set published_at = now() - interval '20 days', final_video_url = 'https://www.instagram.com/' where status = 'published';
insert into content_analytics (workspace_id, content_item_id, platform, recorded_on, views, reach, likes, comments, shares, saves)
select ci.workspace_id, ci.id, 'instagram', (current_date - d)::date, v, r, l, c, sh, sv
from content_items ci, (values
  (70, 2100, 1800, 160, 12, 9, 30), (56, 3400, 2900, 240, 21, 15, 44), (42, 2800, 2400, 210, 14, 11, 38),
  (28, 5200, 4300, 390, 33, 27, 61), (14, 6100, 5100, 420, 41, 30, 72), (3, 7400, 6200, 510, 48, 35, 90)) v(d, v, r, l, c, sh, sv)
where ci.title = 'Cinematic city reel';

insert into scripts (workspace_id, content_item_id, title, hook, introduction, main_content, ending_cta)
select workspace_id, id, 'Behind the camera: intro reel',
  'Most people see the final shot. Here is what it took.',
  'Quick intro: who I am and what I shoot.',
  E'Setup: one light, one lens.\nThe moment the light hits.\nThe grade that makes it cinematic.',
  'Follow for the full breakdown next week.'
from content_items where title = 'Behind the camera: intro reel';

insert into portfolio_items (workspace_id, title, category, client_name, shoot_date, description, is_featured)
select id, t, c::portfolio_category, cl, (current_date - d)::date, ds, f
from workspaces, (values
  ('Winter street lookbook', 'fashion', 'Self-produced', 30, 'Outdoor lookbook, natural light.', true),
  ('Perfume UGC set', 'ugc', 'Local fragrance brand', 60, 'Three UGC ads for paid social.', false)) v(t, c, cl, d, ds, f)
where kind = 'personal_brand';

insert into calendar_events (workspace_id, title, event_type, starts_at, ends_at, location)
select w.id, t, et::event_type,
  ((current_date + d)::timestamp + h * interval '1 hour') at time zone 'Africa/Cairo',
  ((current_date + d)::timestamp + (h + 2) * interval '1 hour') at time zone 'Africa/Cairo', loc
from workspaces w, (values
  ('personal_brand', 'Client call: perfume brand', 'meeting', 1, 13, 'Zoom'),
  ('qatfa', 'Fabric supplier visit', 'production', 4, 11, 'Mahalla'),
  ('qatfa', 'Lookbook shoot planning', 'meeting', 8, 17, 'Studio')) v(k, t, et, d, h, loc)
where w.kind = v.k::workspace_kind;

insert into tasks (workspace_id, title, priority, due_date)
select w.id, t, p::priority_level, (current_date + d)::date
from workspaces w, (values
  ('qatfa', 'Approve tee size chart', 'high', 0),
  ('qatfa', 'Write January drop caption', 'medium', 5),
  ('personal_brand', 'Export portfolio selects', 'medium', 2)) v(k, t, p, d)
where w.kind = v.k::workspace_kind;

insert into client_deals (workspace_id, name, title, contact, deal_type, amount, amount_paid, gift_details, videos_count, photos_count, stories_count, platforms, shoot_date, deadline, status)
select id, n, t, ct, dt::deal_type, a, pd, g, v, ph, st, pl::content_platform[], (current_date + sd)::date, (current_date + dl)::date, s::deal_status
from workspaces, (values
  ('@noir.perfumes', 'Winter scent reel', '@noir.perfumes', 'paid_and_gift', 6000, 3000, '2 perfumes', 2, 6, 3, '{instagram,tiktok}', 2, 6, 'confirmed'),
  ('Urban Kicks', 'Sneaker unboxing', '0100 000 0000', 'gift', null, 0, 'Sneakers, size 43', 1, 0, 2, '{instagram}', 5, 9, 'new'),
  ('Cafe Bloom', 'Menu shoot', 'cafe.bloom@example.com', 'paid', 4500, 4500, null, 1, 15, 0, '{instagram}', -6, -2, 'delivered')
) v(n, t, ct, dt, a, pd, g, v, ph, st, pl, sd, dl, s)
where kind = 'personal_brand';

update brand_settings set tagline = 'New every month', brand_name_alt = 'قطفة',
  colors = '[{"name":"Espresso","hex":"#3B2A20"},{"name":"Olive","hex":"#5B5F3A"},{"name":"Bone","hex":"#E9E2D3"},{"name":"Gold dot","hex":"#C6A66B"}]',
  typography = '[{"role":"Arabic headings","family":"IBM Plex Sans Arabic"},{"role":"Latin","family":"Inter"}]',
  guidelines = E'Gold is used only on the dot of the letter ف.\nOne new piece every month.'
where workspace_id = (select id from workspaces where kind = 'qatfa');
reset role;
