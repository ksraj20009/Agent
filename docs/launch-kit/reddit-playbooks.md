# Reddit Participation Playbooks (Manual ONLY — Zero Bots!)

> **CRITICAL API & BAN WARNING (Verified Dec 2026):**
> Under Reddit's **Responsible Builder Policy (Nov 11, 2025)**, all new OAuth clients require explicit Reddit approval, the `.json` endpoint shut down **May 30, 2026**, and commercial automation is prohibited without a contract.
> **Never run Reddit posting, commenting, or scraping bots.** Automated promo accounts get permanently banned and poison search results for your brand.

Every post/comment below is meant to be **read, adapted, and posted personally by you** — leading with real value and transparently disclosing you built the tool.

---

## General Reddit Golden Rules
- Follow the **9:1 rule**: 9 genuinely helpful answers/comments (no link!) for every 1 post mentioning your project.
- Disclose clearly: *"Full disclosure: I built this free BYOK proxy..."*
- Lead with **tradeoffs and what didn't work** (Reddit hates marketing speak and loves blunt honesty).
- Paste **real code snippets / checklists** directly inside the post so readers get value even if they never click a link.
- Check each subreddit's current sidebar rules (especially self-promo / "Show-off Saturday" threads) right before posting.

---

## Subreddit-Specific Playbooks

### 1. `r/AI_Agents`
- **What resonates:** Horror stories of runaway agent loops, practical guardrails, cost caps, approvals queues for tool calls, and MCP security.
- **Post angle:** *"Checklist we built after seeing autonomous agents burn tokens in retry loops (plus a free browser calculator & open-stack proxy)"*
- **Value inside post (no click needed):**
  - 4 concrete guardrails: hard RPM limit, hourly spend velocity cap, `deny-by-default` tool allow-list, and separate public slug vs secret key.
  - Mention `HTTP 429` retry storms and why auto-downgrading models at 80% spend buys headroom.
  - End calmly with a disclosure + link to `/tools` (no login) and repo.

### 2. `r/LangChain`
- **What resonates:** Drop-in `ChatOpenAI` / CrewAI / LangGraph config snippets that stop runaway tool calls without rewriting chains.
- **Post angle:** *"How to add a hard USD cap, kill switch, and secret-leak check to LangChain in 3 lines using `configuration.baseURL`"*
- **Snippet to share:**
  ```ts
  import { ChatOpenAI } from "@langchain/openai";
  const llm = new ChatOpenAI({
    model: "gpt-4o-mini",
    configuration: {
      baseURL: "https://killlatch.vercel.app/api/v1",
      defaultHeaders: { "x-agentgate-id": "ag_live_YOUR_AGENT_KEY" },
    },
  });
  ```
- **Honest note:** Explain clearly that it uses deterministic regex checks + exact SHA-256 caching (not semantic), and link to `/protect/langchain`.

### 3. `r/LocalLLaMA`
- **What resonates:** Privacy, self-hosting, **no vendor lock-in**, custom endpoints (Ollama / vLLM), and extreme skepticism of cloud SaaS claiming "free forever."
- **Post angle:** Do **NOT** pitch hosted cloud first! Talk honestly about:
  - Supporting **Custom SSRF-guarded endpoints** (Ollama/vLLM behind HTTPS) alongside 13 hosted presets.
  - Self-hostability on Next.js + Supabase, BYOK pass-through (zero keys stored), and honest caveats (regex ≠ Llama Guard, Supabase migration hygiene).
  - Ask the community what SSRF or local-endpoint edge cases they care about most.

### 4. `r/selfhosted`
- **What resonates:** Complete Docker/self-host reproducibility, honest data storage boundaries, MIT license, no telemetry bloat.
- **WAIT until:** Full sanitized Supabase migrations are exported (see Checklist Step 2) and repo is public with MIT `LICENSE` confirmed! `r/selfhosted` reviewers will immediately check your SQL migrations and `railway.json` / Vercel config.
- **Do NOT** post here while `v2`/`v6` migrations are incomplete stubs.

### 5. `r/indiehackers`
- **What resonates:** $0 stack breakdowns, 2026 market timing (Helicone / Portkey / OpenRouter M&A), honest lessons from building & fixing SEO bugs (like discovering `agentwall.vercel.app` redirected to a competitor!).
- **Post angle:** *"I spent $0 building a runtime firewall for AI agents — here's the exact free stack + the embarrassing SEO bug I caught before launching"*
- **Great story hook:** Share the real `308 -> agentwall.space` catch, the Rivets Software naming collision decision, and how 6 GitHub Actions workflows replace spammy "growth hacks" at $0.

---

## Pre-Post Readiness Check
- [ ] Repo is public & `security-public-readiness-checklist.md` is green (for technical subreddits).
- [ ] I wrote this reply/post myself (zero bots, zero cross-posting identical spam text).
- [ ] I disclosed clearly that I am the builder.
- [ ] I included honest limits (regex not ML, exact cache not semantic, hobby quotas, CLI not on npm yet).
