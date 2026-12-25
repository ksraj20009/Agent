# Security & Public-Readiness Checklist (Pre-Go-Public Gate)

> **Audit Verdict (from `explorer_survey_2`): `BLOCKED` — DO NOT make `ksraj20009/Agent` public yet (not even temporarily).**
> Public repositories are scraped, cloned, indexed, and scanned within seconds. Flipping visibility only takes one second — wait until every box below is checked.

*(Note: All real Supabase project references and publishable keys are intentionally **redacted** in this checklist.)*

---

## 1. Audit Summary (22 Findings — Redacted)

| Severity | Count | Good News |
| :--- | :---: | :--- |
| **CRITICAL** | **1** (`C1`) | Zero server-side secrets (`service_role`, OpenAI, Anthropic, GitHub, AWS, private keys) found in git history or working tree. |
| **HIGH** | **5** (`H1`–`H5`) | `npm audit` reports **0 vulnerabilities**. |
| **MEDIUM** | **9** (`M1`–`M9`) | Chrome extension zip (`chrome-extension/`) matched all 9 source entries byte-for-byte. |
| **LOW** | **7** (`L1`–`L7`) | Commit history uses only the GitHub noreply email identity. |

### What Automated Code Milestones Address vs. What Requires YOU

- **Addressed in code by Milestone M1 (verify in M4 audit):**
  - `H4`: Add `.agents/` to `.gitignore` so internal metadata/reports cannot be committed.
  - `C1`: Allowlist `agentgate_check_budget` fields (never return `webhooks`, `signing_secret`, `upstream_base_url`), default `is_public_trust: false`, fail-closed on raw `ag_live_*` keys in `/trust/` & `/api/badge/`, plus draft SQL migration `supabase/migrations/20261225000001_public_trust_slug.sql`.
  - `H1` / `M2`: Harden `isPrivateOrMetadataHost` (IPv4-mapped IPv6, `[::]`, DNS helper, webhooks) and strict Gemini `slug` validation.
  - `H2` (repo portion): Scrub `<supabase-project-ref>` and `sb_publishable_***REDACTED***` from `DEPLOY_VERCEL.md` and SQL comments; warn/enforce server-only `SUPABASE_SERVICE_ROLE_KEY`.
  - `H3`: Strip primary provider credentials on cross-provider fallback routing.
  - `M1`, `M3`, `M4`, `M6`–`M9`, `L1`–`L5`, `L7`: ReDoS guards, `zero_log_mode`, error sanitization, CSV formula neutralization, open-redirect/Host reflection fixes, `/api/v1/guard` parity, `allow_tools` exact matching, query-auth tightening, webhook escaping, CSP/headers, updated secret patterns, playground rate limit & `simulated: true`, plus `scripts/test-security-hardening.mjs`.
- **Addressed in repo files by Milestone M3:**
  - `H5` / `L6`: Added draft `LICENSE` (MIT), `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `.github/` templates + `ci.yml` secret guard, `README.md`, `server.json`, and this checklist.

---

## 2. Mandatory Manual Steps (User Action Order)

### Step 1 — Verify `.agents/` Is Ignored & Never Staged
```bash
git status --short
git ls-files .agents   # MUST return empty!
```
- [ ] Confirmed `.agents/` appears in `.gitignore` and `git ls-files .agents` prints nothing.

### Step 2 — Audit Live Supabase Database & Apply Pending Migration (`H2`, `C1`)
Because earlier migration files in git (`v2`, `v6`) were partial mirrors of remotely applied DDL, run these **read-only inspection queries** in the **Supabase SQL Editor**:

```sql
-- 1. Confirm anon has ZERO direct table grants on sensitive tables
SELECT table_schema, table_name, grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee IN ('anon', 'public')
ORDER BY table_name, grantee, privilege_type;

-- 2. Confirm RLS is enabled on ALL public tables (verify count: 16)
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 3. Inspect SECURITY DEFINER RPCs, search_path, and anon EXECUTE grants
SELECT
  p.proname,
  pg_get_function_identity_arguments(p.oid) AS args,
  p.prosecdef AS is_security_definer,
  p.proconfig AS function_config,
  has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_can_execute
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
ORDER BY p.proname;
```

- [ ] Verify `anon` has **0** unexpected `SELECT/INSERT/UPDATE/DELETE` grants on `agents`, `alert_webhooks`, `audit_events`, `policy_templates`, `response_cache`, `custom_guard_rules`, `agent_hourly_spend`, etc.
- [ ] Verify `anon` **cannot** execute `proxy_preflight`, `proxy_record_event`, `proxy_cache_get`, `proxy_cache_set`, `rotate_agent_key`, or `reset_agent_daily_spend`.
- [ ] Verify `rotate_agent_key` and `reset_agent_daily_spend` enforce `auth.uid() = user_id` and `SECURITY DEFINER` RPCs set `search_path = ''` (or locked schema).
- [ ] Apply **`supabase/migrations/20261225000001_public_trust_slug.sql`** (created by M1) so `/trust/[slug]` and `/api/badge/[slug]` stop using secret `ag_live_*` keys.
- [ ] Export complete, **sanitized** DDL migrations into `supabase/migrations/` if you want self-hosters to reproduce the full schema from scratch.
- [ ] *(Optional, extra clean)* Rotate the Supabase publishable/anon key if you want zero reference to the old key anywhere in git history (note: history rewrite with `git filter-repo` is optional because **no** `service_role` or private key entered git history).

### Step 3 — Verify Vercel Production Environment Variables (`H2`, SEO Fix)
In Vercel Dashboard → Project Settings → Environment Variables (Production):
- [ ] Set **`SUPABASE_SERVICE_ROLE_KEY`** (Server-only — NEVER prefix with `NEXT_PUBLIC_`).
- [ ] Set **`NEXT_PUBLIC_SITE_URL`** = `https://killlatch.vercel.app` (or your chosen new free `*.vercel.app` / custom domain).
- [ ] Ensure `AGENTGATE_ALLOW_LOCAL_UPSTREAM` is **unset / false** in production.
- [ ] Configure **Supabase Auth** settings: enable email confirmation, set minimum password length >= 8–12, enable built-in rate limits, and consider free **Cloudflare Turnstile** CAPTCHA.
- [ ] Redeploy production and confirm `/sitemap.xml` and `og:image` no longer reference `agentwall.vercel.app`.

### Step 4 — Rotate Any Shared `ag_live_*` Keys (`C1`)
- [ ] If any live `ag_live_*` agent key was ever placed in a public README, screenshot, `/trust/` link, or chat log, rotate it immediately in `/agents`.

### Step 5 — Visually Inspect Demo Video Binary (`L6`)
- [ ] Watch **`public/killlatch-demo.webm`** (10 MB — or renamed **`public/agentgate-demo.webm`** after M2) frame-by-frame to confirm zero real emails, API keys, Supabase dashboard tabs, browser bookmarks, or private URLs appear anywhere in video or audio.

### Step 6 — Confirm License & Brand Name (`H5`)
- [ ] Confirm you want **`MIT`** in `LICENSE` and `package.json` (drafted by M3 — change to `Apache-2.0` or custom terms before going public if preferred).
- [ ] Decide **Option A** (*"AgentGate Cloud / Proxy"* + Rivets Software disclaimer) vs **Option B** (coined collision-free brand) per [`positioning-and-brand.md`](./positioning-and-brand.md).
- [ ] Update GitHub repo **Description** (currently still says `AgentWall`!) and add **Topics**:
  `ai-agents`, `llm-firewall`, `mcp`, `prompt-injection`, `kill-switch`, `openai-proxy`, `byok`, `budget-cap`, `pii-redaction`, `llm-gateway`, `ai-security`, `helicone-alternative`.
- [ ] Upload a **1280×640 GitHub Social Preview** image (exported from your redesigned brand kit / OG image).

### Step 7 — Enable GitHub Security Protections & Actions Permissions
In GitHub Repository **Settings**:
- [ ] **Code security:** Enable **Secret scanning**, **Push protection**, **Dependabot alerts**, and **Private vulnerability reporting**.
- [ ] **Actions → General → Workflow permissions:** Enable *"Allow GitHub Actions to create and approve pull requests"* (needed by `content-queue.yml` and `release-announce.yml`).
- [ ] *(Optional)* Add the 5 priority $0 secrets from [`free-connectors-catalog.md`](./free-connectors-catalog.md).

### Step 8 — Final Local Verification & Re-Audit
```bash
npm run lint
npx tsc --noEmit
npm run test:security
npm run build
npm audit --omit=dev
git status
```
- [ ] All checks pass with exit code `0`, working tree contains only intended committed changes, and `grep` confirms zero live Supabase refs or keys in tracked files.
- [ ] Re-run final security verification across M1+M2+M3 changes (Milestone M4).

---

## 3. Exact Command to Flip Repository Public (ONLY When ALL Boxes Above Are Checked)

```bash
# Run manually ONLY after explicit review & sign-off:
gh repo edit ksraj20009/Agent --visibility public --accept-visibility-change-consequences
```

After flipping public:
1. Update `IS_REPO_PUBLIC` in `src/lib/site.ts` (if gated in M2) and redeploy.
2. Follow [`mcp-registry-and-directories.md`](./mcp-registry-and-directories.md) to publish `server.json` via `mcp-publisher`.
3. Run Phase B LLM recall baseline prompts from [`llm-audit-prompts.md`](./llm-audit-prompts.md).
