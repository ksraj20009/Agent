# AgentWall v3 — Safe AI Context Pilot, CodeWall Reviewer & Universal Runtime Firewall

> **100% Free-Tier ($0 / ₹0) · Zero API Keys Needed for Web Pilot & Code Review · 100% ToS-Safe & Account-Safe**

AgentWall combines two tools under one Deep Navy (`#0A0F2C`) / Electric Violet (`#7B2FFF`) / Neon Mint (`#00FFB2`) / Crimson (`#FF3B5C`) shield:

1. **Zero-API-Key Context Vault, Prompt Pilot & CodeWall Reviewer** for **ChatGPT, Claude, Gemini, Perplexity** web users (plus a downloadable Manifest V3 Chrome Extension).
2. **Universal BYOK Runtime Firewall & Kill-Switch** (compatible with all **AgentGate** headers) for **Antigravity MCP**, OpenAI, Anthropic Claude, Google Gemini, OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Fireworks, Perplexity, Cerebras, Cohere, and Ollama/vLLM/LiteLLM.

---

## Quick Start & Demo

- **User Guide & Official Demo Video:** Open `/guide` (or watch `/agentwall-demo.webm` directly).
- **1-Click Deploy on Vercel Free:**
  [![Deploy on Vercel Free](https://img.shields.io/badge/Deploy-Vercel%20Free-7B2FFF)](https://vercel.com/new/import?s=https://github.com/ksraj20009/Agent)
  Set two public env vars: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **Safe Chrome Extension (MV3):** Download `/agentwall-chrome-extension.zip`, unzip, enable **Developer mode** at `chrome://extensions`, and click **Load unpacked**.

---

## 100% ToS-Safe & Legal Guarantee (Zero Ban Risk)

| AgentWall DOES (100% Safe) | AgentWall NEVER DOES (Zero Risk) |
| --- | --- |
| Stores your Context Vault privately in Supabase (RLS) or Chrome local storage | Never auto-clicks Send or presses Enter on any AI site |
| Enhances rough voice/text drafts & scrubs emails, phones & API keys before you send | Never reads cookies, auth tokens, passwords, or private chat history |
| Inserts text into the chat box ONLY when YOU click Enhance | Never runs headless bots, scrapers, or CAPTCHA bypasses |
| Runs CodeRabbit-style static security checks locally (0 API keys) | Never stores your OpenAI / Anthropic / Gemini API keys |

---

## Zero-API-Key Features (Dashboard → Context Pilot & Code Review)

- **Context Vault (`/api/context`):** Persist role, goals, tech stack, brand voice, image/video style, constraints, and auto-learned memory notes per user (Supabase RLS).
- **Prompt Pilot (`/api/prompts`):** Voice dictation or messy draft → intent-aware Power Prompt formatted for ChatGPT, Claude (XML tags), Gemini (studio image/video briefs), Perplexity (citation tables), Antigravity, Midjourney, or Runway + automatic PII/secret redaction.
- **Reply-to-Memory Loop (`/api/prompts` analyze mode):** Paste an AI reply back to auto-save extracted decisions into Memory & draft your next prompt.
- **Goal Queues (`/api/goals`):** Break any big goal into persistent multi-step checklists.
- **CodeWall Reviewer (`/api/review`):** 15+ static security & quality rules (hardcoded secrets, SQLi, XSS, command injection, SSRF, CORS wildcard, weak crypto, missing Supabase RLS, empty catches, TS `any`). Grades A–F (0–100), generates PR Markdown reports & 1-tap AI Fix Prompts, and redacts secrets before storage.

---

## Universal Runtime Firewall Endpoints (BYOK · AgentGate-Compatible)

| Protocol | Endpoint | Compatible With |
| --- | --- | --- |
| OpenAI Chat Completions | `POST /api/v1/chat/completions` | OpenAI, OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Fireworks, Perplexity, Cerebras, Cohere, Ollama, vLLM |
| OpenAI Responses API | `POST /api/v1/responses` | OpenAI Agents SDK, Codex |
| Anthropic Native Messages | `POST /api/v1/messages` | Anthropic SDK, Claude Code, Claude Agent SDK |
| Google Gemini Native v1beta | `POST /api/v1beta/models/{model}:generateContent` | Gemini SDK, Google ADK, streaming |
| **MCP Firewall Server** | `POST /api/v1/mcp` | **Antigravity**, Cursor, Windsurf, Claude Desktop (`mcp_config.json`) |
| Universal REST Tool Guard | `POST /api/v1/guard` | LangGraph, CrewAI, AutoGen, n8n, Zapier, Make, Python/Go/Rust |
| Live Congestion & Budget Status | `GET /api/v1/status` | Self-throttling AI agents |

Response headers include `X-Protected-By: AgentGate-Firewall`, `X-AgentGate-Status`, `X-AgentGate-Spend-USD`, `X-AgentWall-Shield`, and `X-AgentWall-Safe-Mode: HUMAN-IN-LOOP-BYOK`.

### Connect to Antigravity (`mcp_config.json`)

```json
{
  "mcpServers": {
    "agentwall-firewall": {
      "url": "https://<your-domain>/api/v1/mcp",
      "headers": {
        "x-agentgate-id": "ag_live_..."
      }
    }
  }
}
```

MCP Tools: `agentgate_check_action`, `agentgate_check_budget`, `agentgate_redact_pii`, `agentgate_verify_prompt`.

---

## Security, Congestion & Cost Controls

- **Instant Kill Switch** (Master + per-agent): `403 AGENTGATE_KILL_SWITCH_ACTIVE`
- **Adaptive Congestion / Loop Limiter**: Atomic Postgres 1-minute bucket (`strict` or `burst_grace` +25%)
- **Hourly Spend Velocity Cap (`$/hr`)**: `429 AGENTGATE_HOURLY_RATE_EXCEEDED`
- **Hard Daily USD Budget Cap (`$/day`)**: `429 AGENTGATE_BUDGET_EXCEEDED`
- **Prompt Injection & Secret Shield**: `403 AGENTGATE_INJECTION_DETECTED`
- **PII Redaction & High-Risk Tool Gate**: Queues blocked calls into **Pending Approvals**
- **Webhooks & Audit Trail**: Slack/Discord/HMAC-SHA256 webhooks (`/api/webhooks`), reusable policy blueprints (`/api/policies`), immutable audit log (`/api/audit`), CSV/JSON ledger export

## Stack & Security Posture

- Next.js 16 App Router · React 19 · Tailwind CSS 4 · TypeScript · Supabase Auth/Postgres/Realtime
- **14 tables**, all with **Row Level Security (`rls_enabled: true`)** and zero `anon` table privileges
