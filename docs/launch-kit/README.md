# KillLatch — $0 Growth, Brand & Launch Kit

> **Budget Rule:** Strictly **$0** (no paid APIs, ads, SaaS subscriptions, or paid directories).
>
> **Safety Gate:** Repository `ksraj20009/Agent` remains **PRIVATE** and **nothing in this folder has been posted publicly**. Complete [`security-public-readiness-checklist.md`](./security-public-readiness-checklist.md) and confirm brand naming + license before publishing anything.

**Canonical Live URL:** `https://killlatch.vercel.app`
**Repository (Pending Public Release):** `https://github.com/ksraj20009/Agent`
**Current Working Name:** `KillLatch` *(see collision advisory in [`positioning-and-brand.md`](./positioning-and-brand.md))*

---

## Start Here (Recommended Reading Order)

| Order | Document | Purpose |
| :---: | :--- | :--- |
| **1** | [`security-public-readiness-checklist.md`](./security-public-readiness-checklist.md) | Why the repo is currently `BLOCKED` from going public, exact manual Supabase/Vercel/GitHub checks, and final `gh repo edit` command. |
| **2** | [`positioning-and-brand.md`](./positioning-and-brand.md) | 2026 M&A opening, Rivets Software `KillLatch` collision advisory, Option A/B naming choices, 1-file rename guide (`src/lib/site.ts`), and anti-hype voice rules. |
| **3** | [`free-connectors-catalog.md`](./free-connectors-catalog.md) | Verified Dec 2026 free vs. paid/closed APIs, the **5 priority $0 connectors** you can set up today, and exact GitHub Secret names. |
| **4** | [`24x7-agent-workflows.md`](./24x7-agent-workflows.md) | Honest explanation of "10,000 agents" vs. policy-compliant automation, plus how the 6 GitHub Actions workflows run 24/7 at $0. |
| **5** | [`llm-audit-prompts.md`](./llm-audit-prompts.md) | Copy-paste prompts to get critical feedback from ChatGPT, Claude, Gemini, Perplexity, and DeepSeek — both **while private** and **after public**. |

---

## Ready-to-Review Launch & Channel Packs

| File | Channel / Use Case | Mode |
| :--- | :--- | :--- |
| [`mcp-registry-and-directories.md`](./mcp-registry-and-directories.md) | Official MCP Registry (`server.json`), MCP.so, Glama, Smithery, MCPServers.org, Cursor/LobeHub, Awesome Lists | Free (highest dev intent) |
| [`show-hn.md`](./show-hn.md) | Hacker News `Show HN` title options, founder comment & skeptical FAQ prep | Manual only |
| [`devto-launch-article.md`](./devto-launch-article.md) | Full technical launch article with `canonical_url` pointing to live site | Dev.to API (draft first) or manual |
| [`bluesky-mastodon-pack.md`](./bluesky-mastodon-pack.md) | 10 concise posts (<= 300 chars) + optional manual X drafts | Bluesky/Mastodon API (human-approved) |
| [`reddit-playbooks.md`](./reddit-playbooks.md) | Value-first manual participation guides for `r/AI_Agents`, `r/LocalLLaMA`, `r/LangChain`, `r/selfhosted`, `r/indiehackers` | Manual ONLY (no bots!) |
| [`youtube-shorts-and-ig-pack.md`](./youtube-shorts-and-ig-pack.md) | FFmpeg repurposing plan, 3 Short/Reel scripts, IG carousel outline & Nov 2026 YouTube API note | Semi-auto (YouTube) / Manual (IG) |
| [`product-hunt-kit.md`](./product-hunt-kit.md) | Week-6+ launch kit (hold until real user quotes exist) | Manual only |

---

## Verified Product Facts (Use Consistently Everywhere)

- **6 proxy/guard protocols:** `openai_chat`, `openai_responses`, `anthropic_messages`, `gemini_generate`, `mcp_tool_guard` (Streamable HTTP `2025-03-26`, 5 tools), `rest_guard` (`/api/v1/guard`).
- **14 provider presets:** OpenAI, Anthropic, Gemini, OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Fireworks, Perplexity, Cerebras, Cohere, Custom (SSRF-guarded).
- **Shields:** **14 built-in prompt injection regex rules** + Base64 decoding (up to 6 chunks), **8+ secret leak detectors**, **7 PII redaction categories**, custom keyword/regex rules (`BLOCK` / `REDACT` / `HOLD`).
- **Cost & reliability:** Kill switch (`HTTP 403`), RPM loop guard + hourly/daily USD caps (`HTTP 429`), auto-downgrade at 80% spend, SHA-256 **exact** response cache (not semantic), auto-fallback routing, shadow mode, HMAC-SHA256 alert webhooks.
- **Companions & viral surfaces:** Zero-dep CLI (`node cli/agentgate.mjs` — **not on npm yet**), unpacked MV3 Chrome extension (**not on Chrome Web Store yet**), 9 free browser tools on `/tools`, 9+ `/protect/[slug]` integration guides, `/trust/[agent_id]` + dynamic SVG badges, Share Catch 1200×630 PNG export.
- **Honest disclosures:** Homepage playground `loop` preset is **simulated**; checks are deterministic regex (avoid "zero latency" — say "sub-millisecond regex checks"); free tier is bounded by your Vercel/Supabase Hobby quotas; zero fabricated stars, user counts, or testimonials.
