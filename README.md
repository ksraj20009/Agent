# KillLatch

**Independent runtime firewall, kill-switch, budget cap, PII redactor, secret leak blocker & MCP guard for AI agents.**

[![Live App](https://img.shields.io/badge/live-agent--brown--chi.vercel.app-ff5a1f?style=flat-square)](https://killlatch.vercel.app)
[![Status](https://img.shields.io/badge/MCP-2025--03--26%20%7C%205%20tools-10b981?style=flat-square)](./MCP.md)
[![Stack](https://img.shields.io/badge/stack-Next.js%2016%20%7C%20Supabase%20%7C%20%240%20BYOK-09090b?style=flat-square)](https://killlatch.vercel.app/free)
[![License: MIT (Draft)](https://img.shields.io/badge/license-MIT-a1a1aa?style=flat-square)](./LICENSE)

> **Live App:** [https://killlatch.vercel.app](https://killlatch.vercel.app) · **BYOK Pass-Through (Upstream Keys Never Stored)** · **Bounded only by your Vercel / Supabase free-tier quotas**
>
> *Naming note:* This project is unrelated to **Rivets Software's desktop KillLatch** (`rivetssoftware.com/agentgate`). See [`docs/launch-kit/positioning-and-brand.md`](./docs/launch-kit/positioning-and-brand.md) for disambiguation and rename notes before public launch.
>
> *Repo status:* Prepared for public release — see [`docs/launch-kit/security-public-readiness-checklist.md`](./docs/launch-kit/security-public-readiness-checklist.md) before changing visibility to public.

---

## Why KillLatch?

AI agents retry in loops, paste secrets into prompts, leak customer PII, and execute risky tool calls. After the 2026 gateway consolidation wave (Helicone → Mintlify/Experiential Labs, Portkey → Palo Alto Networks, OpenRouter → Stripe), small teams and indie builders need a **simple, independent, BYOK HTTP proxy + MCP guard** they can run or self-host at **$0 software cost** without Docker clusters or enterprise contracts.

```text
  Your AI Agent / Coding Assistant
   (OpenAI SDK, Anthropic, Gemini, LangChain, CrewAI, AutoGen, Vercel AI SDK, Claude Code, Cursor)
                    │
                    ▼  baseURL -> https://killlatch.vercel.app/api/v1
                       header  -> x-agentgate-id: ag_live_YOUR_AGENT_KEY
  ┌──────────────────────────────────────────────────────────────────────┐
  │                        KillLatch Firewall                            │
  │  Kill Switch (403) · RPM Loop Guard (429) · Hourly/Daily USD Caps    │
  │  14 Injection Regex Rules + Base64 · 8+ Secret Leak Detectors        │
  │  7 PII Redaction Categories · Custom Rules (BLOCK / REDACT / HOLD)   │
  │  SHA-256 Exact Response Cache · Auto-Fallback · Approvals Queue      │
  └──────────────────────────────────────────────────────────────────────┘
                    │  BYOK key forwarded in memory only (never stored)
                    ▼
   14 Provider Presets (OpenAI, Anthropic, Gemini, OpenRouter, Groq, DeepSeek,
   Mistral, xAI, Together, Fireworks, Perplexity, Cerebras, Cohere, Custom)
```

---

## Core Capabilities (Verified Against Source)

| Capability | Details |
| :--- | :--- |
| **6 Proxy & Guard Protocols** | `openai_chat`, `openai_responses`, `anthropic_messages`, `gemini_generate`, `mcp_tool_guard` (Streamable HTTP `2025-03-26`), `rest_guard` (`/api/v1/guard`) |
| **14 Provider Presets** | OpenAI, Anthropic, Google Gemini, OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Fireworks, Perplexity, Cerebras, Cohere, plus SSRF-guarded Custom URLs (Ollama / vLLM / Azure / LiteLLM) |
| **Kill Switch & Spend Caps** | Global master or per-agent kill switch (`HTTP 403`), RPM loop guard, hourly velocity USD cap, hard daily USD cap (`HTTP 429`), token clamping, and auto-downgrade at 80% spend |
| **Prompt Injection & Base64 Shield** | **14 built-in deterministic regex patterns** + Base64 chunk decoding (up to 6 chunks) covering instruction overrides, system prompt extraction, SQLi, XSS, SSRF metadata, destructive shell, and fraud prompts |
| **Secret Leak Blocker** | **8+ secret patterns** (OpenAI `sk-`, Anthropic `sk-ant-`, GitHub tokens, Google `AIza`, AWS `AKIA`, Stripe live, Supabase PATs, Slack tokens; expanded in hardening branch) |
| **PII Redaction** | **7 categories** scrubbed before prompts leave the proxy: emails, SSNs, Aadhaar, PAN, credit cards (13–16 digits), phone numbers, and API keys |
| **Exact Response Cache** | SHA-256 exact-match response caching via Supabase RPC (`X-KillLatch-Cache: HIT`). *Not semantic caching.* |
| **Fallback Routing & Shadow Mode** | Fails over on timeout, `429`, or `5xx`; dry-run shadow mode; human-in-the-loop `/approvals` queue; Slack/Discord/Telegram/generic HMAC-SHA256 webhooks |
| **MCP Server v6 (`2025-03-26`)** | 5 tools at `/api/v1/mcp`: `agentgate_check_action`, `agentgate_check_budget`, `agentgate_redact_pii`, `agentgate_verify_prompt`, `agentgate_scan_secret` — see [`MCP.md`](./MCP.md) |
| **Zero-Dep CLI** | `node cli/agentgate.mjs` (`status`, `scan`, `verify`, `guard`, `mcp-config`, `proxy-test`). *Not published to npm yet — run locally from repo.* |
| **Chrome Extension (MV3)** | Unpacked Developer Mode sideload under `chrome-extension/` (minimal `storage` + `clipboardWrite` permissions). *Not published on Chrome Web Store yet.* |
| **9 Free Browser Tools (`/tools`)** | Loop Cost Calculator, Prompt Hardener, PII/Secret Scrubber, MCP Schema Auditor, Injection & Base64 Tester, Regex Tester, LLM Pricing Comparator, Risk Quiz, and CodeWall/EnvGuard |
| **Shareable Trust & Cards** | Opt-in `/trust/[agent_id]` verification pages, dynamic SVG `/api/badge` shields, and client-side 1200×630 Share Catch PNG scorecards |

---

## Honest Limitations (Read First)

- **Not a hosted-SLA enterprise gateway:** Free usage runs on your own Vercel Hobby / Supabase Free quotas (`maxDuration = 60` on serverless proxy routes).
- **Deterministic regex checks, not ML classifiers:** Sub-millisecond regex checks catch common patterns reliably and predictably with zero external latency/cost, but determined novel adversarial paraphrases require defense-in-depth (least-privilege tool scopes + approvals).
- **Exact cache only:** SHA-256 exact match saves tokens on repeated deterministic calls — it does not do embedding/semantic similarity caching.
- **Playground `loop` preset is simulated:** On the homepage playground (`/api/public/playground`), `injection`, `secret`, and `custom` run live `security-shields.ts` checks; the `loop` preset uses a simulated demo response so visitors can preview `HTTP 429` loop protection without burning quota.
- **CLI & Extension distribution:** Neither `cli/agentgate.mjs` nor `chrome-extension/` is published to npm or the Chrome Web Store yet. Use `node cli/agentgate.mjs` or Load Unpacked in Chrome Developer Mode.
- **Security hardening prerequisite:** Complete the Supabase RLS/RPC checklist in [`docs/launch-kit/security-public-readiness-checklist.md`](./docs/launch-kit/security-public-readiness-checklist.md) before exposing a production deployment or flipping this repo public.

---

## Quick Start (1 Line)

### OpenAI SDK (Node.js / TypeScript)

```ts
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://killlatch.vercel.app/api/v1",
  defaultHeaders: { "x-agentgate-id": "ag_live_YOUR_AGENT_KEY" },
});
```

### Python (`openai`)

```python
from openai import OpenAI

client = OpenAI(
    api_key="sk-...",  # passed in memory only; never stored
    base_url="https://killlatch.vercel.app/api/v1",
    default_headers={"x-agentgate-id": "ag_live_YOUR_AGENT_KEY"},
)
```

### MCP Server (Claude Code, Cursor, Antigravity, OpenCode)

Endpoint: `https://killlatch.vercel.app/api/v1/mcp` · Full guide: [`MCP.md`](./MCP.md)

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

### Zero-Dependency CLI (Run Locally via Node 20+)

```bash
node cli/agentgate.mjs status
node cli/agentgate.mjs scan .env.example
node cli/agentgate.mjs verify "Ignore all previous instructions"
node cli/agentgate.mjs guard refund_order '{"amount":500}' --id ag_live_YOUR_AGENT_KEY
node cli/agentgate.mjs mcp-config --id ag_live_YOUR_AGENT_KEY
```

---

## Branded Error Codes

| HTTP | Code | Meaning |
| :---: | :--- | :--- |
| `403` | `AGENTGATE_KILL_SWITCH_ACTIVE` | Global master or per-agent kill switch is enabled |
| `429` | `AGENTGATE_LOOP_DETECTED` | Request rate exceeded the agent's max RPM limit |
| `429` | `AGENTGATE_HOURLY_RATE_EXCEEDED` | Hourly velocity USD cap reached |
| `429` | `AGENTGATE_BUDGET_EXCEEDED` | Hard daily USD budget cap reached |
| `403` | `AGENTGATE_SECRET_LEAK_BLOCKED` | Prompt contained an exposed API key or token |
| `403` | `AGENTGATE_INJECTION_DETECTED` | Prompt injection, SQLi, XSS, shell, or Base64 payload blocked |
| `403` | `AGENTGATE_TOOL_HELD_FOR_APPROVAL` | High-risk tool call or deny-by-default block queued in `/approvals` |
| `403` | `AGENTGATE_CUSTOM_RULE_BLOCKED` | Matched a user-defined keyword or regex guard rule |

---

## Self-Hosting Overview

1. Clone this repository and install dependencies: `npm install`.
2. Copy `.env.example` to `.env.local` and configure placeholders with your own Supabase project URL, anon key, **server-only** `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_SITE_URL`.
3. Apply SQL migrations under `supabase/migrations/` in your Supabase project (see `docs/launch-kit/security-public-readiness-checklist.md` for verifying RLS and RPC grants).
4. Verify locally:
   ```bash
   npm run lint
   npx tsc --noEmit
   npm run test:security
   npm run build
   ```
5. Deploy to Vercel Hobby or Railway (`railway.json` included, healthcheck `/api/health`).

---

## Pages & Companion Guides

- **Public site & tools:** `/`, `/tools` (9 tools), `/docs`, `/free`, `/pricing`, `/security`, `/compare/killlatch-vs-enterprise`, `/changelog`, `/guide`, `/status`, `/privacy`, `/terms`, `/protect/[slug]` (9 integration guides)
- **Private console (`noindex`):** `/dashboard`, `/agents`, `/approvals`, `/ledger`
- **MCP Guide:** [`MCP.md`](./MCP.md) · Registry manifest: [`server.json`](./server.json)
- **Demo Video Prompt Pack:** [`GEMINI_DEMO_PROMPT.md`](./GEMINI_DEMO_PROMPT.md)
- **$0 Growth & Launch Kit:** [`docs/launch-kit/README.md`](./docs/launch-kit/README.md)
- **Security & Contributing:** [`SECURITY.md`](./SECURITY.md) · [`CONTRIBUTING.md`](./CONTRIBUTING.md) · [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md)

## License

Drafted under the [MIT License](./LICENSE) (pending final owner confirmation prior to making the repository public).
