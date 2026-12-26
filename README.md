# MY STUDIO

A private studio manager for two separate workspaces: **Personal Brand** (videography, editing, content, modeling) and **QATFA · قطفة** (clothing brand). Built with Next.js 16 (App Router), TypeScript, Tailwind CSS 4 and Supabase (Postgres, Auth, Storage).

## Requirements

- Node.js 20.9 or newer (developed on Node 22)
- A Supabase project (free tier works)
- For local development of the database: Docker and the Supabase CLI (installed as a dev dependency, run with `npx supabase`)

## Environment variables

Copy `.env.example` to `.env.local` and fill in:

| Variable | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase dashboard → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Same page → the **publishable** key (`sb_publishable_…`) or the legacy **anon** key |

Never put the `service_role` / secret key in this app. It is not needed, and anything prefixed `NEXT_PUBLIC_` is visible in the browser.

## Supabase setup (production)

1. Create a project at supabase.com. Pick a region close to Egypt (for example Frankfurt).
2. Apply the migrations (choose one):
   - **CLI:** `npx supabase login`, `npx supabase link --project-ref YOUR_REF`, then `npx supabase db push`.
   - **Dashboard:** open SQL Editor and run each file in `supabase/migrations/` in name order.
3. Authentication → Sign In / Providers → **turn off "Allow new users to sign up"**. MY STUDIO is single-user.
4. Authentication → Users → **Add user** → enter your email and a strong password, tick "Auto confirm". Your profile, both workspaces and empty brand records are created automatically by a database trigger.
5. Authentication → URL Configuration → set **Site URL** to your Vercel URL (for example `https://my-studio.vercel.app`).
6. Storage: the private bucket `studio-assets` (50 MB per file) and its access policies are created by the migrations. Nothing to click.

The production database starts completely empty. There is no seed data.

## Local development

```bash
npm install
npx supabase start          # starts Postgres, Auth, REST and Storage in Docker, applies migrations
cp .env.example .env.local  # then use the URL and publishable key printed by `npx supabase status`
npm run dev                 # http://localhost:3000
```

Create a local user (signups are disabled in `supabase/config.jsonc`):

```bash
npx supabase status -o env   # shows SERVICE_ROLE_KEY / SECRET_KEY for the LOCAL stack only
curl -X POST http://127.0.0.1:54321/auth/v1/admin/users \
  -H "apikey: <local secret key>" -H "Authorization: Bearer <local secret key>" \
  -H "Content-Type: application/json" \
  -d '{"email":"owner@mystudio.local","password":"Studio-Test-2026","email_confirm":true,"user_metadata":{"full_name":"Your Name"}}'
```

Optional sample records for reviewing the dashboard locally (never on production):

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v email=owner@mystudio.local -f supabase/dev/optional-sample-data.sql
```

## Database changes

- Every schema change is a new file in `supabase/migrations/` (`npx supabase migration new <name>`). Never edit a migration that has already been applied to production.
- Reset local data and re-apply everything: `npx supabase db reset`.
- Regenerate TypeScript types after a change: `npx supabase gen types typescript > src/lib/supabase/database.types.ts`.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 -f supabase/tests/rls_test.sql   # RLS + integrity, local only
```

Browser tests (local only; they wipe the LOCAL database first):

```bash
LOCAL_SECRET_KEY=<local secret key> tests/e2e/reset-local.sh   # db reset + test owner
npm run build && npm start                                      # in another terminal
npx -y -p puppeteer-core node tests/e2e/full.mjs /tmp/shots /path/to/fixtures
```

Language and theme check (needs the optional sample data loaded): `node tests/e2e/prefs.mjs /tmp/prefs-shots`.

`full.mjs` expects a fixtures folder with `product.png`, `logo.png`, `brief.pdf` and `bad.exe` (any small files with those types).

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel: **Add New → Project**, import the repository. Framework preset: Next.js (detected).
3. Add the two environment variables above for Production (and Preview if you use it).
4. Deploy. Then set the Supabase **Site URL** to the deployed URL (step 5 above).

## Project layout

```
src/
  app/
    (auth)/login/        sign-in page and server action
    (app)/               signed-in area: layout with sidebar, dashboard, workspaces, shared modules, settings
    auth/signout/        POST route that ends the session
  components/
    shell/               sidebar, workspace switcher, user menu, mobile drawer
    forms/               EntityDrawer (forms generated from the registry) and field inputs
    feedback/            drawer, confirm dialog, toasts
    content/ portfolio/ analytics/ qatfa/ calendar/ tasks/ assets/ search/ settings/
                         one folder per module
    charts/              Recharts wrappers with the validated chart palette
    media/               uploader and media tiles
    dashboard/ ui/ records/
  lib/
    entities/            registry (every record type and its fields), option lists, validation, time zones
    actions/             server actions: save / patch / delete, uploads, search
    supabase/            server, browser and proxy clients + generated database types
    data/                server-side queries per page
  proxy.ts               refreshes the session and redirects signed-out visitors
supabase/
  migrations/            schema, RLS and storage policies
  tests/rls_test.sql     database security checks
tests/e2e/               browser tests (phase1.mjs, full.mjs) and reset-local.sh
  dev/                   optional local-only sample data
```

See `PROJECT_STATUS.md` for progress and next steps.
