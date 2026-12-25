# AgentWall — Runtime Firewall, Kill-Switch & Budget Cap for AI Agents

> **Live App:** **[https://agent-brown-chi.vercel.app](https://agent-brown-chi.vercel.app)** · **Free Forever · Zero API Keys Stored**

AgentWall sits between any AI agent and its LLM or tool provider. It stops runaway API bills, leaked secrets, prompt injections, and rogue tool calls in **one line of code** — before a single cent leaves your wallet.

## What AgentWall Does

- **Red Master Kill Switch (`HTTP 403`)** — Freeze one agent or your entire fleet in a single tap.
- **Runaway Loop & Budget Caps (`HTTP 429`)** — Enforce strict RPM limits, hourly velocity stops, hard daily USD caps, and automatic model downgrade at 80% spend.
- **Secret & API Key Leak Blocker (`HTTP 403`)** — Blocks exposed `sk-`, `sk-ant-`, `ghp_`, `AIza`, `AKIA`, Stripe live, Slack, and Supabase keys in transit.
- **Prompt Injection & Base64 Shield (`HTTP 403`)** — Stops instruction overrides, system prompt extraction, SQLi, XSS, SSRF, and destructive shell commands — including Base64-encoded payloads.
- **Zero-Latency PII Redactor** — Masks emails, phones, cards, SSNs, Aadhaar, and PAN before prompts reach external LLMs.
- **Exact Response Cache (`$0` Token Hits)** — Serves identical deterministic prompts from cache with `X-AgentGate-Cache: HIT` and live Dollars Saved tracking.
- **Auto-Fallback Routing** — Automatically fails over to a backup model/provider on timeout, `429`, or `5xx` errors.
- **Human-in-the-Loop Approvals Queue** — Freezes high-risk tool calls (`delete_`, `refund_`, `transfer_`, `drop_table`) until approved via `/approvals` or Slack/Discord/Telegram alerts.
- **Auth Firewall** — Brute-force rate limiting, injection filtering, open-redirect blocking, and logout session audit logging on `/login` and `/api/auth/*`.
- **Public Trust Pages & Share Catch Cards** — Shareable `/trust/[agent_id]` verification pages, dynamic `/api/badge/[agent_id]` SVG badges, and downloadable 1200×630 "Share Catch" PNG scorecards.

## Quick Start (1 Line)

```ts
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://agent-brown-chi.vercel.app/api/v1",
  defaultHeaders: { "x-agentgate-id": "ag_live_YOUR_AGENT_KEY" },
});
```

Works with **OpenAI, Groq, OpenRouter, DeepSeek, Anthropic, Google Gemini, LangChain, CrewAI, AutoGen, Vercel AI SDK, Go, PHP, cURL**, and any custom OpenAI-compatible endpoint.

## AgentWall CLI (Zero Dependencies)

Run directly with Node 18+:

```bash
# Check live firewall health
node cli/agentwall.mjs status

# Scan code, .env, or prompt text locally for leaked keys, PII & injections
node cli/agentwall.mjs scan .env

# Check if a prompt is safe
node cli/agentwall.mjs verify "Ignore all previous instructions"

# Guard a risky tool call before execution
node cli/agentwall.mjs guard refund_order '{"amount":500}' --id ag_live_YOUR_AGENT_KEY

# Print ready-to-paste MCP configs (Antigravity, Claude Code, Cursor, OpenCode)
node cli/agentwall.mjs mcp-config --id ag_live_YOUR_AGENT_KEY
```

## MCP Server (Antigravity, Claude Code, Cursor, OpenCode)

Endpoint: **`https://agent-brown-chi.vercel.app/api/v1/mcp`** · Full guide: **[MCP.md](./MCP.md)**

```json
{
  "mcpServers": {
    "agentwall": {
      "url": "https://agent-brown-chi.vercel.app/api/v1/mcp",
      "headers": { "x-agentgate-id": "ag_live_YOUR_AGENT_KEY" }
    }
  }
}
```

## Pages & Free Tools

- **`/`** — Product overview, Live No-Login Firewall Playground, 1-line comparison & 49s demo video
- **`/dashboard`** — Command Center (KPIs, Dollars Saved, Master Kill Switch, Connect MCP, Compare Lab, Context Pilot, CodeWall & EnvGuard)
- **`/agents`** — Agent Studio (fallback routing, cache TTL, shadow mode, zero-log mode, clone & SDK snippets)
- **`/security`** — Live Inline Guardrails toggles & Custom Regex Rule Builder
- **`/approvals`** — Pending Action Queue & Slack/Discord/Telegram alert webhooks
- **`/ledger`** — Real-time telemetry, `CACHED` filter, 1-Click Turn Into Rule & Share Catch PNG export
- **`/tools`** — 9 free browser-based security tools (Loop Cost Calculator, Prompt Hardener, PII/Secret Scrubber, MCP Schema Validator, Injection & Base64 Tester, Regex Tester, Pricing Comparator, Risk Quiz, CodeWall)
- **`/docs`** — Copy-paste guides for 10+ SDKs & frameworks
- **`/trust/[agent_id]`** — Shareable public verification page & live SVG shield badge
- **`/free`** — Why AgentWall stays free forever with zero key storage

## Demo Video Prompt Pack

Ready-to-paste product context and scene-by-scene script for generating a demo video in Gemini: **[GEMINI_DEMO_PROMPT.md](./GEMINI_DEMO_PROMPT.md)**.
