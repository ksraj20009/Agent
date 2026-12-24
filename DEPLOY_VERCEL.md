# Deploy AgentWall Free on Vercel (2 Minutes · ₹0 / $0)

## Option A — 1-Click Import (Recommended on Phone)
1. Open: https://vercel.com/new/import?s=https://github.com/ksraj20009/Agent
2. Sign in to Vercel with GitHub (Hobby Free plan — $0/month).
3. Under **Environment Variables**, add these two public variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://olnfjpghncsvkcmgkbsm.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `sb_publishable_sGBXn0-p0km8ak6X8q86pA_KRTmcfZy`
   - *(Optional, for SEO sitemap/OG links)* `NEXT_PUBLIC_SITE_URL` = `https://<your-vercel-domain>.vercel.app`
4. Tap **Deploy** — Vercel builds Next.js 16 automatically in ~60 seconds.

## Option B — Let the Agent Deploy via CLI
Create a free token at https://vercel.com/account/tokens and save it as `VERCEL_TOKEN`. Then ask to deploy, and the agent runs:
```bash
npx vercel --prod --yes --token "$VERCEL_TOKEN"
```

## Required Post-Deploy Step (For Magic Link & Email Signup)
1. Open your Supabase project (`olnfjpghncsvkcmgkbsm`) → **Authentication → URL Configuration**.
2. Set **Site URL** to `https://<your-vercel-domain>.vercel.app`.
3. Add **Redirect URL**: `https://<your-vercel-domain>.vercel.app/auth/callback`.

## Verify After Launch
- Open `/status` → confirm all 4 live checks return green.
- Open `/api/health` → confirms `version: "5.0.0"`, `rls_tables: 14`, and `supabase_configured: true`.
- Install on phone: Chrome menu → **Add to Home Screen** (PWA manifest & orange shield icons included!).
