# Verified Free Connectors & Marketing APIs Catalog ($0 Only)

> **Verified as of December 25, 2026.** Every platform listed as "FREE" requires **$0 API fees and no credit card**. Always re-check primary documentation if setting up after December 2026, as API tiers change frequently.

**Currently connected in your environment:** `github` (`ksraj20009`), `gdrive`, `gmail`, `google-cloud-agy-remote-beta`. **Zero** social/marketing connectors are attached yet.

---

## 1. The 5 Priority $0 Connectors to Create Right Now

Adding just these **5 free credentials** as **GitHub Repository Secrets** (`Settings → Secrets and variables → Actions`) unlocks all human-approved automation in `.github/workflows/` immediately at $0:

| # | Connector | How to Create (Free, No Card) | GitHub Secret Name(s) | Unlocks Workflow(s) |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Bluesky (AT Protocol)** | Create account → Settings → Privacy & Security → **App Passwords** (zero app review!) | `BSKY_HANDLE`, `BSKY_APP_PASSWORD` | `release-announce.yml` (human-approved) |
| **2** | **Dev.to (Forem API)** | Dev.to account → Settings → Extensions → **DEV Community API Keys** | `DEVTO_API_KEY` | `release-announce.yml` (uploads **draft** `published: false`) |
| **3** | **Telegram Bot + Channel** | Message `@BotFather` → `/newbot` → add bot as admin to your private ops or public broadcast channel | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | `seo-audit.yml`, `radar.yml`, `release-announce.yml` |
| **4** | **Discord Webhook** | Server Settings / Channel → Integrations → Webhooks → Copy Webhook URL | `DISCORD_WEBHOOK_URL` | `seo-audit.yml`, `radar.yml`, `release-announce.yml` |
| **5** | **IndexNow Key + Bing/GSC** | Generate a random 32-hex key → save `public/<key>.txt` containing the key → verify site in Bing Webmaster Tools & Google Search Console | `INDEXNOW_KEY` | `indexnow.yml` (pushes sitemap URLs on deploy) |

*Optional Phase 2 (still $0):* `MASTODON_INSTANCE` + `MASTODON_ACCESS_TOKEN` (instant per-instance OAuth token — respect instance bot rules!), YouTube Data API v3 OAuth, LinkedIn `w_member_social` personal profile token, PostHog Cloud key or Vercel Web Analytics, Resend API key.

*Note on repository behavior:* Every workflow **gracefully skips** any connector whose secrets are unset — nothing fails red just because you haven't created a connector yet.

---

## 2. Social, Video, Community & Publishing APIs (Verified Dec 2026)

### Tier 1 — Best $0 Automation & Developer Reach

| Platform | Cost | Verified Free API Limits | Auth / Review Friction | Recommended Role | Primary Source(s) |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **GitHub** (Actions, Releases, Discussions, Topics, Pages) | **$0** | **Unlimited free standard runner minutes on PUBLIC repos**; private repos capped at **2,000 min/mo** (Linux 2-core overage $0.006/min since Jan 1, 2026) | `GITHUB_TOKEN` (already connected!) | Core 24/7 engine, release drafts, radar summary, intake triage | [GitHub Pricing](https://github.com/pricing), [Actions Billing Docs](https://docs.github.com/en/actions/concepts/billing-and-usage), [2026 Pricing Changes](https://github.com/resources/insights/2026-pricing-changes-for-github-actions) |
| **Bluesky (AT Protocol)** | **$0** | **5,000 write pts/hr (~1,666 creates/hr), 35,000 pts/day (~11,666 creates/day)** (CREATE=3, UPDATE=2, DELETE=1). 300 graphemes, 4 images (2 MB), video up to **10 min / 300 MB (25/day or 10 GB/day)** since Aug 2026 | Handle + App Password (instant, no review) | #1 developer social channel | [Bluesky Rate Limits](https://bsky.network/docs/rate-limits/), [Upload-Post Guide](https://www.upload-post.com/bluesky-api/), [OpenTweet](https://opentweet.io/answers/bluesky-limits) |
| **Mastodon** | **$0** | Default **300 statuses / 3 hrs** (varies per instance) | OAuth app token (instant, per instance) | Cross-post release notes & tips (follow instance bot rules!) | [Pendpost Limits](https://pendpost.com/blog/social-media-api-posting-limits) |
| **Dev.to (Forem API)** | **$0** | `POST /api/articles` & `PUT` updates with `api-key` header + `canonical_url` support | Free API key (instant) | Technical articles & changelog deep-dives (upload as draft first) | [Forem API Docs](https://developers.forem.com/api), [Dev.to 2026 Guide](https://dev.to/ankitg12/publishing-to-devto-programmatically-in-2026-what-actually-works-2nkd) |
| **Discord Webhooks / Bot** | **$0** | **30 msg/min per webhook**, **50 req/sec per bot**, 2,000-char messages, rich embeds | Webhook URL / Bot Token (instant) | Ops digest, regression alerts, community changelog | [Discord Rate Limits](https://docs.discord.com/developers/topics/rate-limits), [Conferbot](https://www.conferbot.com/limits/discord) |
| **Telegram Bot API** | **$0** | **~1 msg/sec single chat, 20 msg/min group, 30 msg/sec bulk** (free tier) | BotFather token (instant) | Founder alert channel + public release broadcast | [Telegram Bots FAQ](https://core.telegram.org/bots/faq), [Activepieces](https://www.activepieces.com/blog/telegram-bot-api-rate-limits-file-sizes-errors) |
| **YouTube Data API v3** ⭐ | **$0** | **100 `videos.insert` uploads/day** (1 unit each, dedicated bucket since June 1, 2026 — replaced old 6/day / 1,600-unit cap!), 100 searches/day, **10,000 units/day** other calls. **Nov 2, 2026 reversal: unverified API projects are NO LONGER forced to private mode!** | Free GCP OAuth 2.0 *(note: OAuth test mode refresh tokens expire in 7 days unless app is published!)* | Automated demo clips, Shorts & weekly blocked-threat clips (FFmpeg) | [YouTube Quota Cost](https://developers.google.com/youtube/data/determine_quota_cost), [Nov 2, 2026 Revision History](https://developers.google.com/youtube/data/revision_history), [Social-API](https://social-api.ai/blog/youtube-api-quota-2026-upload-limit) |

### Tier 2 — Free APIs With Review Friction (Add Later, Manual First)

| Platform | Cost | Verified Limits | Gate / Friction | Strategy | Source |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **LinkedIn API** | **$0** | `w_member_social` (personal) self-serve open; `w_organization_social` (Company Page) approval-gated | Org posting requires Community Mgmt review | Manual founder build-in-public posts first | [LinkedIn Product Catalog](https://developer.linkedin.com/product-catalog), [Microsoft Learn](https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access) |
| **Threads API (Meta)** | **$0** | **250 posts + 1,000 replies + 100 deletions / 24 hrs** (60-day tokens) | Meta App + App Review for Advanced Access | Optional mirror after Meta review | [Meta Threads Docs](https://developers.facebook.com/documentation/threads/overview) |
| **Instagram Graph API** | **$0** | **100 API-published posts / rolling 24 hrs** (JPEG, public media URL). Personal accounts have **no API** (Basic Display closed) | **Business/Creator account + Meta App Review (~15 days) + Business Verification** | Post Reels/carousels manually from FFmpeg exports first | [Unipile IG Audit](https://www.unipile.com/is-the-instagram-api-free/), [Socialync Guide](https://www.socialync.io/blog/instagram-graph-api-posting-guide-2026) |

### Tier 3 — Manual Launch Channels ($0, No Write API)

| Platform | API Status | $0 Role | Source |
| :--- | :--- | :--- | :--- |
| **Hacker News** | Read-only Firebase / Algolia API (`no POST endpoint`) | Monitor mentions via `radar.yml`; **1 high-craft manual `Show HN`** | [HackerNews/API](https://github.com/hackernews/api) |
| **Product Hunt** | GraphQL v2 read/data API; submissions manual | Week-6+ manual launch after real user quotes exist | [PH API v2 Docs](https://api.producthunt.com/v2/docs) |
| **Substack** | No official public write API; free unlimited subscribers | Optional human-written founder essays | [Fabric.so](https://fabric.so/comparison/best-free-newsletter-tool) |

### Tier 4 — Paid / Closed / Restricted Traps (**SKIP at $0!**)

| Platform | Status (Dec 2026) | Exact Trap / Pricing | What to Do Instead | Primary Source(s) |
| :--- | :---: | :--- | :--- | :--- |
| **X (Twitter) API** | **PAID** | **Free tier discontinued Feb 2026.** Pay-per-use: **$0.015/post, $0.20/post WITH A LINK, $0.005/read** (capped 2–3M reads/mo). Legacy Basic $200/mo, Pro $5,000/mo. | Post manually in browser (zero bot login automation — ToS ban!). Prioritize Bluesky & Mastodon. | [Outstand](https://www.outstand.so/blog/x-api-pricing), [Postproxy](https://postproxy.dev/blog/x-api-pricing-2026/) |
| **Reddit API** | **RESTRICTED** | **Responsible Builder Policy (Nov 11, 2025):** all new OAuth clients require explicit Reddit approval. `.json` endpoint shut down **May 30, 2026**. Free 100 QPM OAuth is **approved non-commercial only** (secondary sources report further closures Mar 2027). | **NO Reddit bots** (instant ban). Participate manually & genuinely in dev subreddits. | [Reddit Data API Wiki](https://support.reddithelp.com/hc/en-us/articles/16160319875092-Reddit-Data-API-Wiki), [Data365](https://data365.co/blog/reddit-api-pricing) |
| **Hashnode GraphQL API** | **PAID** | **Free GraphQL API retired May 13, 2026** (reads & writes require Hashnode Pro; no grandfathering). Web editor still free on `*.hashnode.dev`. | Use **Dev.to API** for automated drafts; paste manually to Hashnode if desired. | [Hashnode Changelog (May 13, 2026)](https://hashnode.com/changelog/2026-05-13-graphql-api-paid-access) |
| **Medium API** | **CLOSED** | **"We don't allow any new integrations."** Repo archived Mar 2023. | Manual story importer only (low priority vs owned site + Dev.to). | [PostGate Dec 2026](https://postgate.studio/blog/medium-api) |
| **There's An AI For That (TAAFT)** | **PAID** | **$49 one-time** ($437 w/ newsletter) | Skip! Use free MCP Registry + Awesome Lists + Future Tools. | [SaaSCity](https://saascity.io/best-ai-directories), [Awiser](https://awiser.co/directories/theres-an-ai-for-that) |
| **Toolify.ai** | **PAID** | **$99** | Skip! | [Awiser](https://awiser.co/directories/theres-an-ai-for-that) |
| **Futurepedia.io** | **PAID** | Paid submission | Skip! | [Anslation Nov 2026](https://www.anslation.com/builder/backlinks/ai-tool-directories) |

---

## 3. SEO & Webmaster APIs (All $0)

| Service | Free Limit | Why High Priority | Source |
| :--- | :--- | :--- | :--- |
| **Bing Webmaster Tools + IndexNow** | **$0**; URL Submission API **10,000 URLs/day** (IndexNow instant push) | Directly feeds **Bing, Copilot AI grounding, and ChatGPT Search** | [Bing IndexNow](https://www.bing.com/indexnow/getstarted), [GeoToolbox Dec 2026](https://geotoolbox.ai/blog/bing-webmaster-tools) |
| **Google Search Console API** | **$0**; URL Inspection **2,000/day** (600/min); Sitemaps API | Track impressions, clicks, indexing status *(note: Indexing API 200/day is officially for JobPosting/BroadcastEvent — use Sitemaps API for normal pages!)* | [Google Usage Limits](https://developers.google.com/webmaster-tools/limits) |

---

## 4. Free Web & Product Analytics ($0 — Pick One Only)

| Tool | Verified Free Tier | Best Fit / Caveat | Source |
| :--- | :--- | :--- | :--- |
| **PostHog Cloud** ⭐ | **1,000,000 events/mo + 5,000 session replays/mo** + hard cap (no surprise bill!) + official MCP server | Best for funnel tracking (`playground_test_run` → `tool_used` → `signup_clicked` → `badge_copied`) | [PostHog Pricing](https://posthog.com/pricing) |
| **Vercel Web Analytics (Hobby)** | **50,000 events/mo** included *(note: third-party blog Swetrix claimed 2,500/mo; trust Vercel's official Hobby docs updated Nov 12, 2026)* | Native 1-line `@vercel/analytics` fit | [Vercel Hobby Docs](https://vercel.com/docs/plans/hobby), [Vercel Analytics Limits](https://vercel.com/docs/analytics/limits-and-pricing) |
| **Umami Cloud Hobby** | **100,000 events/mo**, 1 website, 6-mo retention; MIT self-host free | Cleanest cookieless privacy UX | [AnalyticsVS](https://www.analyticsvs.com/tools/umami/) |
| **Cloudflare Web Analytics** | **$0**, cookieless JS beacon (no proxy needed), **1-month retention** | Zero banner overhead, light feature set | [Coupler.io](https://blog.coupler.io/ga4-alternatives/) |
| **Google Analytics 4** | **$0**, 14-mo retention | Heavy script / cookie mismatch for dev privacy brand | [Coupler.io](https://blog.coupler.io/ga4-alternatives/) |

---

## 5. Free Email & Newsletter Tools ($0)

| Tool | Verified Free Tier (Dec 2026) | Best Fit | Source |
| :--- | :--- | :--- | :--- |
| **Kit (formerly ConvertKit)** | Up to **10,000 subscribers** (no automated sequences on free) | Largest free list for monthly changelog digests | [Superframeworks Nov 2026](https://superframeworks.com/articles/best-beehiiv-alternatives) |
| **Beehiiv Launch** | Up to **2,500 subscribers** | Web-archive newsletter | [Superframeworks Nov 2026](https://superframeworks.com/articles/best-beehiiv-alternatives) |
| **Resend** ⭐ | **3,000 emails/mo (100/day)**, 3 domains, React Email + API + webhooks | Transactional alerts & welcome mail in Next.js | [Sequenzy Dec 2026](https://www.sequenzy.com/blog/best-email-tools-with-free-tier) |
| **Loops** | **1,000 contacts, 4,000 sends/mo**, API + official MCP server | SaaS dev product updates | [BestNewsletterPlatforms](https://www.bestnewsletterplatforms.com/free/) |
| **Elastic Email** | **1,000 contacts, 3,000 emails/mo**, API + official MCP server | Bulk/transactional backup | [BestNewsletterPlatforms](https://www.bestnewsletterplatforms.com/free/) |
| **Brevo** | **300 emails/day** | Simple marketing emails | [BVA Tools](https://bva.agency/tools) |
| **Buttondown** | **100 subscribers** (Markdown, API, webhooks, archive) | Minimalist dev changelog from day 0 | [Sequenzy Dec 2026](https://www.sequenzy.com/blog/best-email-tools-with-free-tier) |
| **MailerLite** | **Shrunk Jun/Jul 2026: 250 active subscribers, 2,500 emails/mo** (was 500/12k) | Small lists only | [MailerLite FAQ](https://www.mailerlite.com/help/free-plan-update-faq) |

---

## 6. Free Design, Video & Asset Tools ($0)

- **Satori / `next/og`** — Already in this repo (`src/app/opengraph-image.tsx`). Dynamic social cards & carousel PNGs at $0.
- **FFmpeg** — FOSS CLI for slicing 9:16 Reels/Shorts from the demo video, burning subtitles, normalizing audio.
- **Remotion** — React-to-MP4 programmatic clips *(verify company-size license terms at `remotion.dev/license` before scaling past solo dev)*.
- **Excalidraw** — Free architecture diagrams for README, Dev.to, and `/docs`.
- **Figma Free / Canva Free / ray.so** — Brand kits, carousel slides, crisp code-diff screenshots.
- **Gemini Video:** Use `GEMINI_DEMO_PROMPT.md` manually with your existing Gemini access.
