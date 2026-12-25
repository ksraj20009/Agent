# 24/7 Autonomous Agent Workflows ($0 & Policy-Compliant)

## Straight Answer on "Thousands or Ten Thousands of Agents"

You asked to *"create thousands or ten thousands of agents and every platform marketing stuffs... working on this 24/7."* Here is the honest engineering and brand-safety reality:

1. **Spam swarms get banned immediately:** Running thousands of automated social, comment, DM, or vote accounts violates ToS on X, Reddit, YouTube, Instagram, LinkedIn, Hacker News, Bluesky, and Mastodon. Platforms detect coordinated inauthentic behavior and permanently ban accounts, blacklist domains (`killlatch.vercel.app`), and suspend GitHub accounts.
2. **Trust destruction kills a security product:** No engineer will ever route production OpenAI/Anthropic traffic through a **firewall brand** caught operating spam bots. One exposed bot reply wipes out months of organic credibility.
3. **What ACTUALLY reaches 10,000+ real developers at $0:**
   **1 credible flagship brand + 6 specialized human-approved workflow agents + compounding product & SEO loops.**

---

## Architecture: 6 Growth Agents + CI (Runs Free on GitHub Actions)

> **GitHub Actions Cost Note (Verified Dec 2026):** Public repositories receive **unlimited free standard runner minutes**. Private repositories are capped at **2,000 min/mo** (Linux 2-core overage `$0.006/min` since Jan 1, 2026). All workflows below are **lightweight (< 1–10 min)** and gracefully skip optional connectors if secrets aren't set yet.

```text
  GitHub Repo (ksraj20009/Agent)
   ├── ci.yml                [push/PR]          -> lint, tsc, test:security, build, secret/JSON guard, npm audit
   ├── seo-audit.yml         [daily 06:00 UTC]  -> checks 20 live URLs, sitemap host, llms.txt, og:image, /api/health
   ├── indexnow.yml          [push main]        -> submits changed canonical sitemap URLs to IndexNow (if key set)
   ├── radar.yml             [every 6h]         -> read-only HN/Bluesky/GitHub keyword digest -> Step Summary / TG / Discord
   ├── content-queue.yml     [Mon 08:00 UTC]    -> drafts Dev.to + 3 Bluesky + 1 Short script into Draft PR (human edits!)
   ├── release-announce.yml  [release tag]      -> Draft PR pack -> live API post ONLY on manual publish_live:true
   └── intake.yml            [issues: opened]   -> auto-labels + max 1 idempotent welcome reply with /docs & SECURITY.md
```

### One-Time Repository Setup (Before First Workflow PR)
1. Enable **Settings → Actions → General → Workflow permissions → "Allow GitHub Actions to create and approve pull requests"** (required for `content-queue.yml` and `release-announce.yml` Draft PRs).
2. Add whichever of the **5 priority $0 secrets** you choose in **Settings → Secrets and variables → Actions** (see [`free-connectors-catalog.md`](./free-connectors-catalog.md)).
3. Optionally set **Repository Variable** `SITE_URL` if you later switch to a custom domain or new `*.vercel.app` subdomain (defaults to `https://killlatch.vercel.app`).

---

## Detailed Workflow Safeguards & Approval Gates

| Workflow | Trigger | External Writes | Safety / Anti-Spam Gate | Graceful Skip When Unset |
| :--- | :--- | :--- | :--- | :--- |
| `ci.yml` | `push`/`PR` to `main` | None (`contents: read`) | Blocks `.agents/` tracking, real secret prefixes, retired `agentwall.vercel.app` runtime URLs | Skips `test:security` notice if script missing |
| `seo-audit.yml` | Daily `0 6 * * *` | Single deduped GitHub Issue on failure + optional TG/Discord alert | Read-only GET checks only | Skips Discord/TG alerts if secrets empty |
| `indexnow.yml` | `push` (`src/app/**`, `public/**`) | `POST api.indexnow.org/indexnow` | Checks `<key>.txt` returns HTTP 200 before submitting | Exits 0 cleanly if `INDEXNOW_KEY` unset |
| `radar.yml` | Every 6h `0 */6 * * *` | Read-only queries to HN Algolia, Bluesky public AppView, GitHub Search | **Zero auto-replies.** Human reads digest & decides whether to respond personally | Writes to `$GITHUB_STEP_SUMMARY`; skips TG/Discord if unset |
| `content-queue.yml` | Weekly Mon `0 8 * * 1` | Draft PR under `marketing/queue/YYYY-WW/` | Reads real git commits + actual rule count; **never posts externally** | N/A (always runs free) |
| `release-announce.yml` | `release: published` or `workflow_dispatch` | Draft PR under `marketing/releases/<tag>.md`; live APIs only if `publish_live: true` | **Dev.to always uploads as `published: false` draft.** Requires explicit manual dispatch for Bluesky/Mastodon/TG/Discord | Each connector independently logs skip notice if secret missing |
| `intake.yml` | `issues: opened` | Auto-labels + 1 welcome comment | Idempotency marker (`<!-- agentgate-intake-welcome -->`) guarantees max 1 reply/issue | N/A (repo-local `GITHUB_TOKEN`) |

*Security note:* Every workflow passes untrusted event fields (`issue.title`, `release.body`, step outputs) through `env:` variables rather than inline `${{ ... }}` shell interpolation, uses minimal `permissions:`, and uses only official `actions/checkout@v4` and `actions/setup-node@v4` actions (zero third-party PR-bot actions).

---

## Optional Free 24/7 Relay (If You Ever Outgrow GitHub Actions)

- **Cloudflare Workers Free Tier:** **100,000 requests/day** free — suitable for lightweight cron RSS relays or webhook fans if needed later, without paying for a VPS.

---

## Compounding $0 Distribution Loops (Where Real Scale Comes From)

1. **Dynamic Trust Badge Backlink Flywheel:** Every README displaying `[![Protected by KillLatch](.../api/badge/...)](.../trust/...)` creates permanent developer impressions + referral clicks.
2. **Share Catch 1200×630 PNG Scorecards:** Blocked loops, secret leaks, and injections become watermarked PNG artifacts users share organically in Discord, Bluesky, X, and Slack.
3. **Programmatic SEO (`/protect/[slug]`):** Expand from 9 guides to 25+ high-intent pages (Anthropic, Gemini, Mistral, Ollama, Claude Code, Cursor, OpenCode, n8n, PydanticAI, Mastra, Helicone migration). *Every page must have unique working snippets and error-handling guidance — never thin duplicates (Google spam policy).*
4. **Individual Free Tool Routes (`/tools/<slug>`):** Split the 9 client-side tools into dedicated indexable pages (`loop-cost-calculator`, `pii-scrubber`, `prompt-injection-tester`, `mcp-schema-validator`, etc.).
5. **Official MCP Registry + Awesome Lists:** Publish `server.json` once repo is public; PulseMCP, Glama, and downstream aggregators ingest automatically so AI agents discover the MCP endpoint themselves.
