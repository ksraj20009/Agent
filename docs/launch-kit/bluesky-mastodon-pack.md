# Bluesky, Mastodon & Manual X Post Pack

> **API Rules (Dec 2026):**
> - **Bluesky:** $0 API (Handle + App Password, 300 graphemes max, 5,000 write pts/hr).
> - **Mastodon:** $0 API (instance OAuth token, 300 statuses / 3 hrs default — check your instance's bot policy before automating!).
> - **X (Twitter):** **Free API discontinued Feb 2026** (`$0.015/post`, `$0.20/post` with link). Post manually from a browser only — never automate browser login!

All posts below are strictly **<= 300 characters** (verified at build time), zero hype, zero fake metrics, and ready for human review before publishing.

---

## 10 Ready-to-Review Posts (Bluesky & Mastodon)

### 1. Launch Post (Post After Repo Public & Security Checklist Done)
```text
Built KillLatch — a free, BYOK runtime firewall, kill-switch & MCP guard for AI agents.

1-line baseURL swap -> RPM loop caps, daily USD caps, 14 injection regex rules (+Base64), secret leak blocker & 7 PII redactors. Upstream keys never stored.

https://killlatch.vercel.app
```

### 2. Helicone / 2026 M&A Context
```text
With Helicone in maintenance mode, Portkey joining Palo Alto Networks, and OpenRouter joining Stripe, small teams need a simple independent proxy.

KillLatch runs on Next.js + Supabase free tier (BYOK pass-through, $0 software cost):
https://killlatch.vercel.app/compare/killlatch-vs-enterprise
```

### 3. No-Login Free Tools Spotlight
```text
Before you wire a proxy, try 9 browser-local security utilities with zero login or API key upload:
- Loop cost calculator
- PII & secret scrubber
- Prompt injection + Base64 tester
- MCP schema auditor
- Regex tester

https://killlatch.vercel.app/tools
```

### 4. MCP Server v2025-03-26
```text
Running Claude Code, Cursor, Antigravity, or OpenCode?

KillLatch exposes a Streamable HTTP MCP server (protocol 2025-03-26) with 5 tools: check_action, check_budget, redact_pii, verify_prompt, scan_secret.

Setup guide: https://killlatch.vercel.app/docs#mcp
```

### 5. Secret Leak Prevention
```text
One accidental paste of sk-, ghp_, AKIA, or sbp_ inside an agent prompt leaks straight to an upstream LLM log.

KillLatch catches 8+ secret patterns deterministically before the request leaves the proxy — returning HTTP 403 AGENTGATE_SECRET_LEAK_BLOCKED.

https://killlatch.vercel.app/security
```

### 6. Honest Tradeoffs Post (Builds Real Engineering Trust)
```text
What KillLatch is NOT:
- Not an ML classifier (14 deterministic regex rules + Base64 decode)
- Not semantic caching (SHA-256 exact match)
- Not an enterprise SLA (Vercel/Supabase Hobby quotas)

Auditable, predictable, $0 stack: https://killlatch.vercel.app/free
```

### 7. Multi-Agent Loop Protection (CrewAI / AutoGen / LangChain)
```text
Two autonomous agents stuck replying to each other can drain an API balance in minutes.

Drop a 1-line baseURL proxy in front of CrewAI, AutoGen, or LangChain for RPM loop guards (HTTP 429) + hourly/daily USD caps + a red kill switch:
https://killlatch.vercel.app/protect/crewai
```

### 8. Zero-Dep CLI (Honest Distribution Note)
```text
Don't trust hosted tools yet? Run the zero-dependency CLI straight from Node 20+:

node cli/agentgate.mjs scan .env.example
node cli/agentgate.mjs verify "Ignore all previous instructions"

(Not published to npm yet — run locally from repo.)
https://killlatch.vercel.app/docs
```

### 9. Opt-In Trust Pages & SVG Badges
```text
Shipping an AI agent for a client? Opt in to a shareable /trust/[slug] verification page and dynamic SVG shield badge — using a dedicated non-secret public slug (never your ag_live_ key).

Example docs: https://killlatch.vercel.app/docs
```

### 10. Ask for Brutal Technical Feedback
```text
Looking for honest DevSecOps critiques on KillLatch:
- Missing secret-key regex patterns?
- Edge cases in Base64 prompt-injection decoding?
- Gaps in our 5 MCP guard tools?

Repo (once public) + full machine-readable spec:
https://killlatch.vercel.app/llms-full.txt
```

*(Note for Mastodon: optionally append `#AIAgents #MCP #LLM #OpenSource #DevSecOps` if total length stays inside your instance limit — typically 500 chars.)*

---

## Optional Manual X (Twitter) Launch Thread (Browser Only — NO Paid API!)

**Tweet 1 (no link in tweet 1 if testing organic reach; link in reply):**
> AI agents don't politely stop at $5 when a retry loop breaks — and they happily forward leaked API keys and PII straight to upstream models.
>
> I built KillLatch: a free, BYOK runtime firewall, kill-switch, and MCP guard you drop in with 1 line (`baseURL` + `x-agentgate-id`).

**Tweet 2 (technical list):**
> What actually runs inside the proxy (no ML hype):
> - Kill switch (`HTTP 403`) + RPM loop & daily USD caps (`HTTP 429`)
> - 14 prompt-injection regex rules + Base64 decode
> - 8+ secret leak detectors & 7 PII redaction categories
> - SHA-256 exact cache (not semantic) + auto-fallback
> - MCP v2025-03-26 (5 tools)

**Tweet 3 (honest limits + link):**
> Honest caveats: deterministic regex (not a trained classifier), Vercel/Supabase Hobby quotas, homepage `loop` demo preset is simulated, CLI isn't on npm yet, and unrelated to Rivets Software's desktop KillLatch app.
>
> Live site + 9 no-login browser tools: https://killlatch.vercel.app/tools
