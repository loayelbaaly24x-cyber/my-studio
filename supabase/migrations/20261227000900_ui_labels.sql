-- Custom names for the studio and its sections (Settings → Names).
-- Keys are the built-in English labels, values the owner's chosen names.
alter table public.profiles
  add column if not exists ui_labels jsonb not null default '{}'::jsonb
  check (jsonb_typeof(ui_labels) = 'object' and pg_column_size(ui_labels) < 8000);
