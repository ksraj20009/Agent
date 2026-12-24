# AgentGate — Runtime Firewall, Budget Cap & Kill-Switch for AI Agents

AgentGate is a production-ready, free-tier compatible OpenAI-compatible BYOK proxy and control plane built with **Next.js App Router (16)**, **Tailwind CSS (4)**, and **Supabase (Auth + Postgres + RLS + Realtime)**.

## Core Capabilities

- **Instant Kill Switch**: Global Master Kill Switch + per-agent Kill Switch returning HTTP `403 AGENTGATE_KILL_SWITCH_ACTIVE` before touching upstream LLM providers.
- **Runaway Loop & Rate Limiter**: Atomic Postgres 1-minute buckets (`agent_rate_windows`) work across stateless serverless regions and halt retry storms with HTTP `429 AGENTGATE_LOOP_DETECTED` + `Retry-After`.
- **Hard Daily USD Budget Cap**: Real-time cumulative token & USD spend tracking per agent (`agent_daily_spend`), returning HTTP `429 AGENTGATE_BUDGET_EXCEEDED` when capped.
- **High-Risk Tool & Keyword Gate**: Inspects incoming AND outgoing tool calls and message content (default rules: `delete_`, `refund_`, `transfer_`, `drop_table`), halts execution with `403 AGENTGATE_TOOL_HELD_FOR_APPROVAL`, and queues entries in **Pending Approvals** with Approve / Reject controls.
- **Zero-Storage BYOK Proxy**: Accepts your LLM API key in `Authorization: Bearer <key>` and forwards it in memory—never persisted to Postgres, logs, or browser storage. Supports OpenAI, OpenRouter, Groq, DeepSeek, and SSRF-hardened custom OpenAI-compatible HTTPS endpoints.
- **Branded Headers & Errors**: Every response carries `X-Protected-By: AgentGate-Firewall`, `X-AgentGate-Status: ALLOWED|BLOCKED`, and `X-AgentGate-Spend-USD`.
- **Built-In Live Firewall Tester**: One-tap buttons inside the dashboard fire real HTTP requests at `/api/v1/chat/completions` and update the Action Ledger in real time via Supabase Realtime.

## Deploy to Vercel (Free Hobby Tier)

1. Push this repo to GitHub.
2. Import the repo in [Vercel](https://vercel.com/new).
3. Add these two environment variables (copied from `.env.example` / your Supabase project settings):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Click **Deploy**.

### Optional Hardening
- `SUPABASE_SERVICE_ROLE_KEY`: Server-only secret key (never prefix with `NEXT_PUBLIC_`). When present, `/api/v1/chat/completions` automatically uses it instead of the anon publishable key to invoke `proxy_preflight` and `proxy_record_event`. If you add it, you may optionally revoke `EXECUTE` on those two RPCs from `anon`.

## Integration Snippet

```ts
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY, // Never stored by AgentGate
  baseURL: "https://<your-domain>/api/v1",
  defaultHeaders: { "x-agentgate-id": "ag_live_..." },
});
```

## Automated Verification

```bash
npm run lint
npm run build
node scripts/test-integration.mjs
```
