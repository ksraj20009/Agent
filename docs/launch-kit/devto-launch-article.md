---
title: "Why I Built a $0 BYOK Runtime Firewall & MCP Guard for AI Agents (No Docker Required)"
published: false
description: "How a 1-line HTTP proxy and Streamable HTTP MCP server stop runaway AI loops, secret leaks, and prompt injections on a zero-dollar stack."
tags: ai, security, mcp, opensource
canonical_url: https://killlatch.vercel.app/docs
---

> **Publishing Note:** Upload as `published: false` draft first via `DEVTO_API_KEY` (or paste manually into Dev.to). Publish **only after** [`security-public-readiness-checklist.md`](./security-public-readiness-checklist.md) is complete and live `sitemap.xml` / `og:image` point to the canonical URL. Keep `canonical_url` set so your own site retains search ownership.

---

AI agents fail in expensive ways that regular CRUD apps rarely do:

1. Two CrewAI or AutoGen agents get stuck arguing in a retry loop and burn through an API balance while you sleep.
2. A coding agent reads `.env` and forwards an `sk-` or `AKIA` token inside a prompt to an external model provider.
3. Untrusted web content sneaks a Base64-encoded instruction override straight into an LLM context window.
4. A tool-calling agent invokes `refund_order` or `delete_user` before any human looks at it.

In 2026, the gateway landscape shifted fast too: **Helicone** entered maintenance mode after its Mintlify acquisition (and now displays *"part of Experiential Labs"*), **Portkey** announced an acquisition by Palo Alto Networks (rebranded toward Prisma AIRS), and **Stripe** moved to acquire **OpenRouter**.

Self-hosted **LiteLLM** is great if you already manage Docker/Kubernetes infrastructure. For indie projects, hackathons, and small developer teams, I wanted something much lighter: a **BYOK pass-through HTTP proxy + Streamable HTTP MCP server** you can use or self-host on a **$0 software stack** (Next.js 16 + Supabase free tier + Vercel Hobby).

That project is **[KillLatch](https://killlatch.vercel.app)** *(unrelated to Rivets Software's desktop KillLatch app for macOS/Windows hooks)*.

---

## Architecture in One Diagram

```text
  Agent / Coding Assistant
   (OpenAI SDK, Anthropic, Gemini, LangChain, CrewAI, AutoGen, Vercel AI SDK, MCP)
                │
                │  baseURL: https://killlatch.vercel.app/api/v1
                │  header:  x-agentgate-id: ag_live_YOUR_AGENT_KEY
                ▼
  ┌─────────────────────────────────────────────────────────────────────┐
  │                         KillLatch Proxy                             │
  │  1. Global & Per-Agent Kill Switch (HTTP 403)                       │
  │  2. RPM Loop Guard + Hourly/Daily USD Caps (HTTP 429)               │
  │  3. Auto-Downgrade at 80% Spend + Token Clamping                    │
  │  4. Secret Leak Detector (8+ key patterns) & 7 PII Redactors        │
  │  5. 14 Injection Regex Rules + Base64 Chunk Decoding (up to 6)      │
  │  6. Custom Guard Rules (BLOCK / REDACT / HOLD) + Approvals Queue    │
  │  7. SHA-256 Exact Response Cache & Auto-Fallback Routing            │
  └─────────────────────────────────────────────────────────────────────┘
                │
                │  BYOK key forwarded in memory only (never stored in Postgres)
                ▼
  14 Provider Presets (OpenAI, Anthropic, Gemini, OpenRouter, Groq, DeepSeek,
  Mistral, xAI, Together, Fireworks, Perplexity, Cerebras, Cohere, Custom)
```

---

## 1-Line Drop-In Setup

### Node.js / TypeScript (OpenAI SDK)

```ts
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY, // forwarded in memory only
  baseURL: "https://killlatch.vercel.app/api/v1",
  defaultHeaders: { "x-agentgate-id": "ag_live_YOUR_AGENT_KEY" },
});
```

### Python (`openai`)

```python
from openai import OpenAI

client = OpenAI(
    api_key="sk-...",  # passed in memory only; never persisted
    base_url="https://killlatch.vercel.app/api/v1",
    default_headers={"x-agentgate-id": "ag_live_YOUR_AGENT_KEY"},
)
```

### MCP Server (`2025-03-26`, Streamable HTTP)

For Claude Code, Cursor, Antigravity, or OpenCode, point your MCP config at `/api/v1/mcp`:

```json
{
  "mcpServers": {
    "agentgate": {
      "url": "https://killlatch.vercel.app/api/v1/mcp",
      "headers": { "x-agentgate-id": "ag_live_YOUR_AGENT_KEY" }
    }
  }
}
```

It exposes **5 tools**:
- `agentgate_check_action` — run before risky tool calls, payments, deletes, or shell commands
- `agentgate_check_budget` — inspect kill-switch state, remaining RPM headroom, and spend caps (strictly allowlisted — never exposes webhooks or upstream URLs)
- `agentgate_redact_pii` — scrub emails, SSNs, Aadhaar, PAN, cards, phones, and API keys
- `agentgate_verify_prompt` — scan untrusted text for injection, Base64 jailbreaks, SQLi, or shell commands
- `agentgate_scan_secret` — detect leaked provider tokens before sending or committing

---

## Branded Error Codes Make Debugging Fast

Every block returns a machine-readable code alongside HTTP `403` or `429`:

| HTTP | Code | Meaning |
| :---: | :--- | :--- |
| `403` | `AGENTGATE_KILL_SWITCH_ACTIVE` | Master or per-agent kill switch enabled |
| `429` | `AGENTGATE_LOOP_DETECTED` | Exceeded max RPM loop cap |
| `429` | `AGENTGATE_HOURLY_RATE_EXCEEDED` | Hourly velocity USD cap reached |
| `429` | `AGENTGATE_BUDGET_EXCEEDED` | Hard daily USD cap reached |
| `403` | `AGENTGATE_SECRET_LEAK_BLOCKED` | Exposed API key or token caught in transit |
| `403` | `AGENTGATE_INJECTION_DETECTED` | Injection, SQLi, XSS, shell, or Base64 payload blocked |
| `403` | `AGENTGATE_TOOL_HELD_FOR_APPROVAL` | Risky tool call queued in `/approvals` |
| `403` | `AGENTGATE_CUSTOM_RULE_BLOCKED` | Matched a user-defined keyword/regex rule |

---

## Why Deterministic Rules Instead of an LLM Judge?

An LLM-as-a-judge firewall breaks the `$0` constraint, adds hundreds of milliseconds of latency, and creates a second billing surface that can fail open or be prompt-injected itself.

Using **14 built-in regex patterns + Base64 decoding**, **8+ secret key patterns**, and **7 PII redaction categories**:
- Checks run deterministically in sub-millisecond regex passes (no extra API call).
- Every block is explainable and reproducible with an exact `rule_code`.
- You can inspect and contribute rules in plain TypeScript (`src/lib/security-shields.ts`).

---

## Honest Tradeoffs & Limitations

I'd rather state the edges clearly upfront than oversell a security tool:

- **Not a trained ML classifier:** Determined adversarial paraphrases can evade regex rules — combine runtime checks with least-privilege tool allow-lists and human approvals for destructive actions.
- **Exact cache only:** Response caching uses SHA-256 exact match on normalized requests (`X-KillLatch-Cache: HIT`), **not** semantic embedding similarity.
- **Free-tier boundaries:** Running the stack on Vercel Hobby + Supabase Free means inheriting their quotas (e.g., `maxDuration = 60` on serverless routes).
- **Playground simulation disclosure:** On the homepage playground, `injection`, `secret`, and `custom` run live shield functions; the `loop` preset is simulated so anyone can test `HTTP 429` without exhausting shared quota.
- **CLI & Extension packaging:** `cli/agentgate.mjs` (zero dependencies) and `chrome-extension/` (unpacked MV3) live in the repo — neither is published to npm or the Chrome Web Store yet.
- **Self-host if you prefer:** Never trust any hosted proxy more than you need to — fork, drop in your own Supabase project + `SUPABASE_SERVICE_ROLE_KEY`, and deploy.

---

## Try the 9 Free Browser Tools (Zero Login)

Even if you never sign up or change a `baseURL`, all 9 utilities at **[killlatch.vercel.app/tools](https://killlatch.vercel.app/tools)** run right in your browser:

Loop Cost Calculator · Prompt Hardener · PII & Secret Scrubber · MCP Schema Auditor · Injection & Base64 Tester · Regex Tester · LLM Pricing Comparator · Risk Quiz · CodeWall/EnvGuard

Feedback, missing secret patterns, and threat-model critiques are very welcome in the comments!
