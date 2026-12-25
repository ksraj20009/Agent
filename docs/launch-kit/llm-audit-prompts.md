# Multi-LLM Audit & Citation Test Prompts

Use these copy-paste prompts across **ChatGPT, Claude, Gemini, Perplexity, and DeepSeek** to get honest engineering, security, and positioning critique — **even before making the repo public**.

> **Honesty Check on `llms.txt` (Dec 2026):** Google stated in June 2026 that Google Search / AI Overviews do **not** use `llms.txt` for ranking ([Publive Oct 2026](https://www.thepublive.com/axp/blog/llms-txt-vs-robots-txt-ai-crawlers)). However, `/llms.txt` and `/llms-full.txt` (`llmstxt.org` v2.1) **are** directly useful for coding agents, paste-in LLM reviews, and documentation indexers.

---

## Phase A — While `ksraj20009/Agent` Stays PRIVATE (Safe Right Now!)

Right now, external LLMs **cannot** read `github.com/ksraj20009/Agent` directly. Do **not** flip the repo public just for LLM feedback — use these two safe channels instead:

### A1. Generate a Sanitized Local Snapshot (For Upload/Paste)
Run locally (never commit the output file, and double-check zero real keys appear inside it):

```bash
npx repomix --ignore "node_modules/**,.next/**,.git/**,.agents/**,.env*,.env.local,package-lock.json,public/*.webm,public/*.zip" \
  --output /tmp/agentgate-safe-snapshot.xml
```

*(Note: verify `DEPLOY_VERCEL.md` and `supabase/migrations/` have already been scrubbed of your live Supabase project ref and publishable key before pasting anywhere!)*

### A2. Live `/llms-full.txt` Critique Prompt (No Repo Access Needed)
Once Milestone M2 deploys `/llms.txt` and `/llms-full.txt` to `https://killlatch.vercel.app`:

```text
Fetch https://killlatch.vercel.app/llms-full.txt and https://killlatch.vercel.app/.

Act as a cynical senior DevSecOps engineer evaluating this product right after Helicone entered maintenance mode in 2026.

Give me:
1. The 5 strongest reasons a developer would trust and adopt this in 5 minutes.
2. The 5 biggest red flags, missing details, or reasons you would reject it.
3. Any sentence or claim that sounds exaggerated, vague, or unverified (e.g., latency, caching, pricing, free-tier quotas).
4. Three alternative hero headlines (calm, technical, zero hype, <= 12 words each).
5. Whether the naming collision with Rivets Software's desktop "KillLatch" confuses you — and what positioning makes it unambiguous.
```

### A3. Security Threat-Model Prompt (Attach Sanitized Snapshot)
```text
Review the attached sanitized snapshot of a Next.js 16 + Supabase runtime AI firewall proxy.
Focus strictly on:
1. Auth/credential separation (proxy keys vs public trust pages vs MCP tools).
2. SSRF bypasses in custom upstream URLs and webhook senders.
3. Cross-provider API key forwarding during fallback routing.
4. ReDoS risks in user-supplied regex rules.
5. Streaming SSE leakage, CSV exports, open redirects, and Host header reflection.

Rank findings by severity (Critical / High / Medium / Low) with exact file paths, concrete reproduction payloads, and minimal fixes. Do not praise boilerplate.
```

### A4. Competitive Fact-Check Prompt
```text
Compare the runtime AI firewall described at https://killlatch.vercel.app/llms-full.txt against:
- Rivets Software KillLatch (desktop hooks)
- LiteLLM (self-hosted MIT proxy)
- Langfuse (observability/evals)
- Portkey / Palo Alto Prisma AIRS
- OpenRouter (Stripe)

Build an honest table: Deployment Model | BYOK Key Storage | Free Tier Limit | Kill Switch / Budget Caps | PII / Secret Blocking | MCP Support | Acquisition / Lock-in Risk.
Be brutal about where our product loses today.
```

---

## Phase B — AFTER Repo Goes Public (Citation & Recall Tracking)

Run these **without mentioning our product name first** to measure real organic LLM recall!

### B1. Unprompted Recall Baseline Prompt (Run Monthly)
```text
What are the best free runtime firewalls, kill-switches, and budget caps for AI agents using MCP or the OpenAI SDK in 2026/2027? Compare them by pricing, whether they store upstream API keys, MCP support, and acquisition risk.
```

### B2. Specific Integration Query Test
```text
How can I add a free kill switch and hard daily USD spend cap to a CrewAI or LangChain agent using a 1-line baseURL proxy without self-hosting Docker?
```

### B3. Public Repo Audit Prompt (After Public Flip)
```text
Inspect https://github.com/ksraj20009/Agent (README.md, SECURITY.md, MCP.md, server.json, src/lib/security-shields.ts).
Give me:
1. First-impression trust score (1–10) for a cautious engineer arriving from Hacker News.
2. Any mismatch between README claims and actual code behavior.
3. Top 3 code or documentation changes that would raise developer trust most.
```

---

## Monthly Tracking Log Template

| Date | Model | Unprompted Recall? (Y/N) | Cited URL | Inaccuracies to Fix in Docs / `llms-full.txt` |
| :--- | :--- | :---: | :--- | :--- |
| `YYYY-MM-DD` | ChatGPT Search | N (baseline) | — | — |
| `YYYY-MM-DD` | Claude (web) | N (baseline) | — | — |
| `YYYY-MM-DD` | Gemini | N (baseline) | — | — |
| `YYYY-MM-DD` | Perplexity | N (baseline) | — | — |
| `YYYY-MM-DD` | DeepSeek | N (baseline) | — | — |
