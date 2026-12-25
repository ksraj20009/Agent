# Deploy KillLatch Free on Vercel (2 Minutes · ₹0 / $0)

## Option A — 1-Click Import (Recommended on Phone)
1. Open: https://vercel.com/new/import?s=https://github.com/ksraj20009/Agent
2. Sign in to Vercel with GitHub (Hobby Free plan — $0/month).
3. Under **Environment Variables**, add these variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = `<YOUR_SUPABASE_URL>` (e.g. `https://<YOUR_SUPABASE_PROJECT_REF>.supabase.co`)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `<YOUR_SUPABASE_ANON_KEY>`
   - `SUPABASE_SERVICE_ROLE_KEY` = `<YOUR_SUPABASE_SERVICE_ROLE_KEY>` *(server-only — NEVER prefix with `NEXT_PUBLIC_`)*
   - *(Optional, for SEO sitemap/OG links)* `NEXT_PUBLIC_SITE_URL` = `https://<your-vercel-domain>.vercel.app`
4. Tap **Deploy** — Vercel builds Next.js 16 automatically in ~60 seconds.

## Option B — Let the Agent Deploy via CLI
Create a free token at https://vercel.com/account/tokens and save it as `VERCEL_TOKEN`. Then ask to deploy, and the agent runs:
```bash
npx vercel --prod --yes --token "$VERCEL_TOKEN"
```

## Required Post-Deploy Step (For Magic Link & Email Signup)
1. Open your Supabase project (`<YOUR_SUPABASE_PROJECT_REF>`) → **Authentication → URL Configuration**.
2. Set **Site URL** to `https://<your-vercel-domain>.vercel.app`.
3. Add **Redirect URL**: `https://<your-vercel-domain>.vercel.app/auth/callback`.

## Security Note — Audit RPC `EXECUTE` Grants
Before exposing any deployment publicly, verify in the Supabase SQL Editor that:
- `SUPABASE_SERVICE_ROLE_KEY` is configured as a server-only environment variable (required in production by `src/lib/supabase/proxy-db.ts`).
- `anon` and `public` roles have **zero** direct table grants and have `EXECUTE` **revoked** on `proxy_preflight`, `proxy_record_event`, `proxy_cache_get`, `proxy_cache_set`, `rotate_agent_key`, and `reset_agent_daily_spend`.
- Every `SECURITY DEFINER` RPC explicitly sets `SET search_path = ''`, and user-triggered RPCs verify `auth.uid()`.
- Pending migration `supabase/migrations/20261225000001_public_trust_slug.sql` has been reviewed and manually applied to replace secret `ag_live_` keys in public `/trust/` & `/api/badge/` URLs with non-secret `public_slug` values.

## Verify After Launch
- Open `/status` → confirm all 4 live checks return green.
- Open `/api/health` → confirms `version: "6.0.0"` (or current release), `rls_tables: 16`, and `supabase_configured: true`.
- Install on phone: Chrome menu → **Add to Home Screen** (PWA manifest & orange shield icons included!).

