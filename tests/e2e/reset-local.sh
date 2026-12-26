#!/usr/bin/env bash
# Wipes the LOCAL Supabase database and recreates the test owner. Never point this at production.
set -euo pipefail
cd "$(dirname "$0")/../.."
npx supabase db reset --local
KEY="${LOCAL_SECRET_KEY:?set LOCAL_SECRET_KEY to the local secret key shown by npx supabase status}"
curl -sf -X POST http://127.0.0.1:54321/auth/v1/admin/users \
  -H "apikey: $KEY" -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -d '{"email":"owner@mystudio.local","password":"Studio-Test-2026","email_confirm":true,"user_metadata":{"full_name":"Fatema"}}' >/dev/null
echo "Local database reset; test owner created."
