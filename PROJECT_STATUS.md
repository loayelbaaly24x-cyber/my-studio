# MY STUDIO · Project status

**Current phase:** Phases 1 to 5 built and tested locally. Phase 6 (deploy) is waiting on your Supabase project URL + publishable key and a GitHub/Vercel setup.
**Last updated:** 24 Dec 2026

## Completed

### Phase 1 · Foundation
- Next.js 16.5 App Router + TypeScript (strict) + Tailwind CSS 4, Cache Components on.
- Supabase with `@supabase/ssr` (server client, browser client, session-refreshing `proxy.ts`).
- Email + password sign-in, sign-out, protected routes re-verified on the server (`requireSession`). Public sign-ups disabled.
- Full schema with RLS on every table, private storage bucket with per-workspace folder policies, activity log written by triggers.
- App shell: collapsible sidebar, workspace switcher, nested navigation, mobile top bar + drawer, dark theme with the agreed palette.

### Shared backend (used by every module)
- One registry describes every record type (fields, kinds, which workspace it belongs to, what may be quick-edited). Forms are generated from it.
- Server actions `saveEntity`, `patchEntity`, `deleteEntity`: re-check the session, resolve the workspace on the server (the browser never sends a workspace id), validate every field (dates, money as exact decimals, https-only URLs, hex colors, lengths, enums), allow-list quick edits, and return friendly messages for database errors (duplicate SKU, bad link, etc.).
- Uploads go from the browser straight to the private bucket under `{workspace_id}/…`; the server then validates type/size/path and records the asset, deleting the file if that fails. Files are shown through short-lived signed URLs only. Deleting a record removes its stored files.
- Drawer forms, confirmation dialogs, toasts, optimistic updates with rollback.

### Phase 2 · Personal Brand
- Overview with real stats, upcoming shoots, pending edits, recently published, portfolio summary.
- Content: table / Kanban (drag and drop, plus a select on touch screens) / grid, search, filters by status, type, platform and priority, create / edit / delete.
- Scripts: list + full editor (hook, intro, main content, CTA, editing notes, references) with autosave, word count and spoken-time estimate.
- Production: prep / edit / delivery stages with prep checklist, shot list, location, equipment and delivery status.
- Model Portfolio: projects by category with photo and video uploads.
- Analytics: manual entries per content item; engagement rate calculated as (likes + comments + shares + saves) / reach, in the app and by a database trigger; KPI totals, views-per-week chart, top content.

### Phase 3 · QATFA
- Overview: products, open production, upcoming launches, this month's income / expenses / net, recent activity.
- Brand identity: name, Arabic name, tagline, colors, typography, guidelines, notes, reference links, logo and moodboard uploads.
- Products: grid and table, sizes, colors, cost, price, margin, launch date, images. Duplicate SKUs refused.
- Production orders: supplier, quantity, fabric, cost, per-piece cost, dates, inline status, late deliveries flagged.
- Marketing campaigns: objective, audience, platforms, budget, dates, budget vs recorded spend.
- Content: the same content engine, scoped to QATFA.
- Finance: income and expenses, this month / last month / this year / all, exact totals and net, 12-month income vs expenses chart, expenses by category.

### Phase 4 · Shared modules
- Calendar: month, week and day views, events in either workspace, filters by workspace and type, plus filming / editing / publishing dates from content and expected deliveries from production.
- Tasks: All open / Today / Upcoming / Overdue / Completed, filters, one-click complete.
- Assets: upload to either workspace, save links, filters, search, preview (image, video, PDF), download through a 5-minute link, edit details, delete (file removed from storage).
- Global search (Ctrl K or the Search button): content, scripts, products, tasks, campaigns, portfolio, files and events; results open the record.

### Phase 5 · Dashboard and settings
- Dashboard now includes a content-performance chart and a QATFA income vs expenses chart, both from real records only.
- Settings: edit each workspace's name, description and currency; link to brand identity.

### Clients & collabs (Personal Brand, added 24 Dec 2026)
- New page under Personal Brand for paid work, gifts and collaborations: client or page name, contact, what the job is, deal type (paid, gift, paid + gift, free), agreed amount, paid so far, what they sent, how many videos / photos / stories you owe, platforms, shoot date, delivery deadline, brief and notes.
- Totals at the top: open deals, agreed, received, still owed to you, and videos/photos still owed. Views: Still open, Unpaid, All. "Mark as paid" button on each card. Late deliveries show in red.
- Shoot dates and deadlines appear on the calendar; open deals appear on the Personal Brand overview; deals are in global search and the activity log.
- Table `client_deals` (migration `…0700_client_deals.sql`) with RLS, a database rule that keeps deals in the Personal Brand workspace, and a date-order check.

### Language and theme switches (added 24 Dec 2026)
- Two buttons at the bottom of the sidebar (and on the sign-in page): **عربي / English** and **Light / Dark**.
- Arabic turns the whole interface right-to-left: layout, sidebar, drawers, tables, icons that point a direction, dates and month names. Digits stay Latin. Charts keep time running left to right.
- Every page, form label, option, empty state, toast, validation message and chart label is translated. Text is in `src/lib/i18n/ar.ts` (English phrase → Arabic); a missing phrase falls back to English.
- Light mode is a full second palette (`:root[data-theme="light"]` in `globals.css`); chart colors were re-checked for contrast on white.
- Both choices are saved in cookies on that browser and applied before the page paints, so there is no flash.
- Your own records (titles, names, notes) are shown exactly as you typed them in either language.

## Database (migrations in `supabase/migrations/`)

| File | Contents |
| --- | --- |
| `…0100_foundation.sql` | profiles, workspaces, workspace_members, brand_settings, access helpers, sign-up bootstrap trigger |
| `…0200_content.sql` | content_items (incl. production fields), scripts, portfolio_items, content_analytics |
| `…0300_business.sql` | products, production_orders, marketing_campaigns, income, expenses |
| `…0400_shared.sql` | tasks, calendar_events, assets, activity_log + triggers |
| `…0500_security.sql` | RLS policies, anon lockout, storage bucket and policies |
| `…0600_analytics_engagement.sql` | trigger that fills engagement rate when it is left empty |
| `…0700_client_deals.sql` | client_deals (Personal Brand clients, gifts, deliverables, payments) with RLS and workspace guard |

Design notes:
- All 14 required tables, plus `workspace_members` (so team members can be added later without schema changes), `portfolio_items` (Model Portfolio projects) and `activity_log` (real recent activity).
- Links between records use composite foreign keys `(id, workspace_id)`, so a Personal Brand record can never be attached to a QATFA record, even by a bug.
- Money is `numeric(14,2)` with an ISO currency code (default EGP). Totals are summed in integer cents in the app.
- `published_at` and task `completed_at` are stamped by triggers.

## Tests performed (24 Dec 2026, against a real local Supabase stack)

- `supabase/tests/rls_test.sql`: 17 of 17 pass (bootstrap, ownership, cross-user isolation, cross-workspace links, anon lockout, forged activity, ownership transfer, storage paths, cascade delete, decimal precision).
- `tests/e2e/full.mjs` in headless Chrome on a freshly reset database: **68 of 68 pass**. It creates, edits and deletes real records in every module and checks each result in the database: content create/edit/Kanban move/delete, script autosave, analytics with engagement, portfolio and product image uploads (file present in storage, under the right workspace folder), duplicate SKU refused, production status change, campaign spend, finance totals exact to the piastre (1000.10 + 0.20 − 200.25 = 800.05), brand identity, task completion with timestamp, calendar event stored at the right Cairo time, PDF upload, disallowed file type refused, link save, file delete removes the stored object, global search opening a record, workspace settings, dashboard charts, no sideways scrolling on a 390 px phone screen, and no browser console errors.
- `tests/e2e/deals.mjs` (Clients & collabs): **20 of 20 pass**. Create with every field, balance owed, deliverables, wrong date order refused, gift-only deal, Unpaid view, mark as paid, status change, calendar, overview, activity, edit, Arabic layout, phone screen, delete.
- `tests/e2e/prefs.mjs` (language and theme): **28 of 28 pass**. Clicks the real buttons, checks right-to-left, light colors, that the choice survives a reload, all 19 pages in Arabic + light with no sideways scroll and no console errors, 3 pages on a phone screen, and switching back to dark and English. `full.mjs` was re-run in English after the change: 68 of 68.
- `tests/e2e/phase1.mjs`: 26 of 26 (Phase 1 auth and shell checks).
- `npm run lint`, `tsc --noEmit`, `npm run build`: clean. No errors in the production server log during the runs.

## Known issues / limitations

- Not yet connected to your hosted Supabase project or deployed to Vercel: that needs your project URL and publishable key (never the secret key).
- Analytics numbers are typed in by hand; nothing is pulled from Instagram/TikTok/YouTube automatically.
- Finance totals count EGP entries. The forms record everything in EGP; other currencies would need conversion rules first.
- If you edit an analytics entry's reach later, clear the engagement field to have it recalculated.
- Password reset by email is not built (single user; reset from the Supabase dashboard).
- Interface text is English or Arabic (switch in the sidebar). The language choice is per browser, not per account. Workspace descriptions and anything else you typed stay in the language you typed them in.

## Next steps (Phase 6 · Deploy)

1. You create (or pick) a Supabase project and give the project URL and publishable key.
2. Run the migrations on it (`supabase db push`), create your user in the Supabase dashboard, keep sign-ups off.
3. Private GitHub repository, then import it in Vercel with the two environment variables.
4. Smoke test on the live URL with the e2e script (against a test user), then start using it with empty data.


## 2026-12-27 — Workspace names + notifications

- **Rename workspaces** in Settings → Workspaces. A custom name replaces "Personal Brand" / "QATFA" everywhere (sidebar, switcher, page eyebrows, tags) in both languages (`makeT(lang, names)` in `src/lib/i18n/core.ts`).
- **Notifications** (migration `20261227000800_notifications.sql`):
  - `notifications` (in-app list, deduplicated per item/date) and `push_subscriptions` tables, RLS: owner-only; clients cannot insert notifications.
  - `generate_notifications()` builds reminders: 8 AM summary, publishing today, tomorrow's shoots / client shoots / client deliveries / editing deadlines / tasks / production deliveries / launches (from 7 PM), overdue tasks and client deliveries (once), calendar events within 75 min.
  - `dispatch_push()` posts each new reminder with pg_net to `/api/push` (Bearer `PUSH_SECRET`), which sends Web Push with VAPID. Dead endpoints (404/410) are removed via `drop_push_subscription` (secret-checked).
  - pg_cron job `studio-notifications` runs both every 15 minutes. `private.settings` holds `site_url` and `push_secret` (not exposed by the API).
  - Bell in the sidebar / mobile header (`refresh_my_notifications()` keeps it current even without cron). Settings → Notifications turns push on per device; PWA manifest + service worker (`public/sw.js`).
- Tested: RLS 17/17 plus notification access checks, full 68/68, deals 20/20, prefs 28/28, push chain DB → pg_net → /api/push → encrypted VAPID request → 410 cleanup against a local endpoint. Real delivery to a phone could not be tested from the sandbox.
