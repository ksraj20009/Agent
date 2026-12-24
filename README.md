# AgentWall v5 — White & Orange AI Firewall, MCP Connector & Context Shield

> **100% Free-Tier ($0 / ₹0) · Bold White & Blaze Orange UI · Installable PWA · Zero Ban Risk**

Put a hard wall between **every AI & your money**. AgentWall protects **Antigravity MCP, Claude Code, OpenCode, Cursor, Claude Desktop, OpenAI, Anthropic, Google Gemini, Groq, DeepSeek, OpenRouter**, and **ChatGPT/Claude/Gemini/Perplexity** web users.

## Quick Launch on Vercel Free (2 Minutes)

[![Deploy on Vercel Free](https://img.shields.io/badge/Deploy-Vercel%20Free-FF5500?style=for-the-badge)](https://vercel.com/new/import?s=https://github.com/ksraj20009/Agent)

Full step-by-step instructions (including Supabase Auth Redirect URLs for Magic Link & voice `microphone=(self)` support): see **[DEPLOY_VERCEL.md](./DEPLOY_VERCEL.md)**.

Required public environment variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## All Pages & Routes

- **`/`** — Landing page, **49s HD Demo Video**, zero-signup **Live Mini-Sandbox**, Without vs With comparison & **Interactive Savings Calculator**
- **`/dashboard`** — 10-tab Control Plane: `Agents`, `Connect MCP` (9 configs + Live Ping + Self-Hosted Badge + Policy Export/Import JSON), `Without vs With` Lab, `Context Pilot` (12 templates + Voice + Vault + Goals), `Code & Env` (CodeWall + EnvGuard), `Analytics`, `Approvals`, `Ledger`, `Policies & Alerts`, `Test` + **`⌘K` Quick Jump**
- **`/guide`** — Complete user manual, video demo, MCP/CLI setup, ToS-safe matrix & Chrome Extension `.zip` download
- **`/pricing`** — Transparent `$0 / ₹0` forever plans & interactive USD/INR Savings Calculator
- **`/security`** — Trust Center, 14-table RLS architecture, branded response headers & ToS-safe compliance
- **`/status`** — Live browser probes against `/api/health`, `/api/v1/models`, `/api/v1/mcp` & `/api/badge`
- **`/privacy`** & **`/terms`** — Plain-English Privacy Policy & Terms of Service / Acceptable Use
- **SEO & PWA:** `/manifest.webmanifest`, `/opengraph-image` (1200×630 White & Orange share card), `/robots.txt`, `/sitemap.xml`, `/icon.svg`, `/icons/icon-{192,512}.png`
- **Badge API:** `GET /api/badge?label=AgentWall&status=PROTECTED` (self-hosted SVG badge)

## Security & Free-Tier Guarantees

- Zero stored LLM API keys (BYOK memory-only proxy, pre-log redaction)
- 14 Supabase Postgres tables with strict Row Level Security (`rls_enabled: true`) & zero `anon` table privileges
- Chrome Extension MV3 (`["storage", "clipboardWrite"]` only) — never auto-submits, reads cookies, or risks provider bans
- `vercel.json` hardened with HSTS, `X-Frame-Options: DENY`, `nosniff`, and `microphone=(self)` for voice dictation
