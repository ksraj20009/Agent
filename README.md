# AgentGate v6 — 100% Free Runtime Firewall & Kill-Switch for AI Agents

> **Deep Obsidian (`#0B0D12`) · Signal Orange (`#FF5A1F`) · Pure Crisp White (`#FFFFFF`) · Optional Light Mode · $0 Forever**

Put a hard wall between **every AI agent & your wallet**. Built for **OpenAI, Groq, OpenRouter, DeepSeek, Anthropic, Google Gemini, LangChain, CrewAI, AutoGen, Vercel AI SDK, Antigravity MCP, Claude Code, OpenCode & Cursor** — zero API keys stored, 100% free-tier compatible.

## Quick Launch on Vercel Free (1 Click)

[![Deploy on Vercel Free](https://img.shields.io/badge/Deploy-Vercel%20Free-FF5A1F?style=for-the-badge)](https://vercel.com/new/import?s=https://github.com/ksraj20009/Agent)

Full setup guide: **[DEPLOY_VERCEL.md](./DEPLOY_VERCEL.md)**.

Required environment variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## All 10 Core Pages + SEO Hubs

1. **`/`** — Obsidian/Orange/White Hero, live DB global counter, **No-Login Firewall Playground** (Prompt Injection, Secret Leak, Runaway Loop), 1-line Before vs After, Bento grid, `$0 Catch` manifesto, Savings Calculator & 49s Demo Video
2. **`/dashboard`** — Command Center with KPIs (incl. **Dollars Saved**), Master Kill Switch, `⌘K` Quick Jump, mobile bottom nav & all 10 interactive console tabs
3. **`/agents`** — Agent Studio (create/edit/delete/clone, **Automatic Fallback Provider**, **Fail-Closed/Open**, model auto-downgrade at 80% cap, system prompt prefix/suffix, cache TTL, public trust toggle & SDK snippets)
4. **`/security`** — Live **Inline Guardrails** (PII Redactor, Secret Leak Blocker, Injection Shield, Deny-by-Default, Exact Cache, Shadow Mode, Zero-Log) + **Custom Regex Rule Builder** (`/api/rules`) + Trust Center
5. **`/approvals`** — Pending Action Queue with 1-tap Approve/Reject + **Discord / Telegram / Slack / HMAC** webhook alerts
6. **`/ledger`** — Filterable Action Ledger incl. **`CACHED`**, **"1-Click Turn Into Rule"**, and downloadable **1200×630 Orange/Dark/White "Share Catch" PNG Scorecard** (`<canvas>`)
7. **`/trust/[agent_id]`** — Shareable Public Trust Page with active shields, stats & copyable Markdown/HTML README badges (`/api/badge/[agent_id]`)
8. **`/tools`** — Free client-side AI Security Tools Hub (no login): Loop Cost Calculator, System Prompt Hardener, PII & Secret Scrubber, MCP/JSON Schema Validator, Injection & Base64 Tester, Regex Rule Tester, LLM Pricing Comparator, Risk Score Quiz & CodeWall/EnvGuard
9. **`/docs`** — 1-line integration docs for OpenAI SDK, Python, cURL, LangChain, CrewAI, AutoGen, Vercel AI SDK, MCP, Groq, OpenRouter, DeepSeek, Go & PHP + Error Code Reference
10. **`/free`** — Transparent `$0 Free Forever` & Zero-Key-Storage Architecture Manifesto

Bonus SEO & Ecosystem pages: **`/protect/[slug]`** (`openai`, `groq`, `openrouter`, `deepseek`, `langchain`, `crewai`, `autogen`, `vercel-ai-sdk`, `mcp`), **`/compare/agentgate-vs-enterprise`**, **`/changelog`**, **`/guide`**, **`/pricing`**, **`/status`**, **`/privacy`**, **`/terms`**.

## Proxy v6 Security & Cost Pipeline

- **Headers on every response:** `X-Protected-By: AgentGate-Firewall`, `X-AgentGate-Status: ALLOWED|BLOCKED|CACHED`, `X-AgentGate-Spend-USD`, `X-AgentGate-Saved-USD`, `X-AgentGate-Cache`, `X-AgentGate-Fallback`
- **Secret Leak Blocker:** Blocks `sk-`, `sk-ant-`, `ghp_`, `AIza`, `AKIA`, `sk/rk_live_`, `sbp_`, `xox*` before reaching upstream (`403 AGENTGATE_SECRET_LEAK_BLOCKED`)
- **Prompt Injection + Base64 Decoder:** 14+ injection/SQLi/shell/XSS/SSRF rules decoded across plain & Base64 text
- **PII Redactor:** Emails, phones, SSNs, credit cards, Aadhaar & PAN scrubbed pre-upstream
- **Exact Response Cache:** SHA-256 deterministic cache in Supabase (`response_cache`) — serves hits at `$0` token cost & increments `estimated_saved_usd`
- **Automatic Fallback Routing:** Fails over on network error, `429`, or `5xx` to backup provider/model
- **16 RLS-Enabled Supabase Tables:** Zero `anon` privileges, full tenant isolation
