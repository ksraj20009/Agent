# Gemini Demo Video Prompt Pack — AgentWall

Copy-paste the prompt below directly into the **Gemini app** (or Veo / script generator) to create a punchy **45–60 second viral launch video** for **AgentWall** (no underscore, dot, comma, or dash).

**v7 Highlights to Feature:**
- Multi-Agent **Workflows Studio (`/workflows`)**: run **Agent A + Agent B** in parallel or sequential handoff with a unified All Tasks Monitor
- **Google/GitHub OAuth, 6-Digit Email OTP, Magic Link, Password & Reset Password** protected by the Auth Firewall
- Zero-dep CLI (`agentwall`), MCP Firewall (`v7.0.0`), dual headers (`X-Protected-By: AgentWall-Firewall` + legacy `X-AgentGate-*` aliases)

---

## Copy-Paste Prompt for Gemini

> Create a high-energy, dark-mode SaaS product demo video (45–60 seconds, 16:9 widescreen, plus a 9:16 Reels/Shorts cutdown) for **AgentWall — The 100% Free Runtime Firewall & Kill-Switch for AI Agents**.
>
> **Live Product URL:** `https://agent-brown-chi.vercel.app`
>
> **Brand Visual Identity:**
> - Background: Deep Obsidian Dark (`#0B0D12`) with subtle grid texture
> - Cards: Elevated Charcoal (`#141821`) with `1px solid #232936` borders
> - Primary Accent: Signal Orange (`#FF5A1F`) & Terracotta (`#D35400`)
> - Headlines: Pure Crisp White (`#FFFFFF`)
> - Safe/Allowed status: Mint (`#10B981`)
> - Blocked/Kill-Switch status: Crimson (`#EF4444`)
> - Typography: Bold Inter headlines + JetBrains Mono code/headers
> - Signature element: Geometric Orange & White Shield-Gate logo + pulsing orange `"AGENTGATE ACTIVE"` pill
>
> **Core Problem (Hook, 0–6s):**
> Fast cuts of an AI agent stuck in an infinite loop burning OpenAI credits (`$200/hr`), an exposed `sk-proj-...` key leaking in a prompt, and a rogue bot trying to call `refund_all_orders()`. Bold white text slams in: *"What stops your AI agent at 2 AM?"*
>
> **The 1-Line Fix (6–16s):**
> Show Before vs After code on screen:
> - **BEFORE (red border):** `new OpenAI({ apiKey: process.env.OPENAI_API_KEY })` — *"No kill switch. No cap. No guard."*
> - **AFTER (orange border):**
> ```ts
> new OpenAI({
>   apiKey: process.env.OPENAI_API_KEY,
>   baseURL: "https://agent-brown-chi.vercel.app/api/v1",
>   defaultHeaders: { "x-agentgate-id": "ag_live_..." },
> });
> ```
>
> **Live Firewall Blocking Action (16–32s):**
> Rapid UI montage showing AgentWall's real features blocking threats in milliseconds:
> 1. **Test Prompt Injection** → `HTTP 403 AGENTGATE_INJECTION_DETECTED` (including Base64-obfuscated jailbreaks)
> 2. **Test Secret Leak** → `HTTP 403 AGENTGATE_SECRET_LEAK_BLOCKED` (`ghp_...`, `sk-...`, `AIza...`, `AKIA...`)
> 3. **Test Runaway Loop** → `HTTP 429 AGENTGATE_LOOP_DETECTED` + daily USD budget cap + `X-AgentGate-Saved-USD` ticking up
> 4. **Zero-Latency PII Redactor** scrubs emails, phones, cards, Aadhaar & PAN inline
> 5. **Exact Response Cache** hits `X-AgentGate-Cache: HIT` at `$0` token cost
> 6. **Red Master Kill Switch** flips ON → entire fleet freezes instantly (`HTTP 403`)
>
> **MCP, CLI & Viral Trust Ecosystem (32–46s):**
> Show connecting AgentWall to **Antigravity, Claude Code, Cursor & OpenCode** via MCP (`https://agent-brown-chi.vercel.app/api/v1/mcp`) with 5 built-in tools:
> `agentgate_check_action`, `agentgate_check_budget`, `agentgate_redact_pii`, `agentgate_verify_prompt`, `agentgate_scan_secret`
> Flash the CLI scanning `.env`: `node cli/agentgate.mjs scan .env` → `[CRITICAL] openai_key`
> Show the **Public Trust Page** (`/trust/[agent_id]`), **Downloadable "Share Catch" PNG Scorecard**, **Free Tools Hub** (`/tools` — 9 free client-side tools), and **Auth Firewall** protecting `/login`.
>
> **Closing Call-to-Action (46–55s):**
> High-contrast white-and-orange closing frame with logo:
> *"Zero key storage. Zero LLM markup. 100% Free Forever."*
> CTA: **"Try the live no-login playground at agent-brown-chi.vercel.app"**
>
> **Voiceover Tone:** Confident, crisp, founder-friendly (no buzzword fluff). Electronic minimal synth beat with tactile click/shield-lock SFX on every blocked alert.

---

## Real Technical Facts Gemini Can Quote Accurately
- **Response Headers:** `X-Protected-By: AgentWall-Firewall`, `X-AgentGate-Status: ALLOWED|BLOCKED|CACHED`, `X-AgentGate-Spend-USD`, `X-AgentGate-Saved-USD`, `X-AgentGate-Cache: HIT|MISS`, `X-AgentGate-Fallback: true`, `X-AgentGate-Auth-Firewall: ACTIVE`
- **Supported Providers (14):** OpenAI, Anthropic, Gemini, Groq, OpenRouter, DeepSeek, Mistral, xAI, Together, Fireworks, Perplexity, Cerebras, Cohere, Custom (Ollama/vLLM)
- **Frameworks:** OpenAI SDK, Python, cURL, LangChain, CrewAI, AutoGen, Vercel AI SDK, Go, PHP, MCP
- **Pages:** `/`, `/dashboard`, `/agents`, `/security`, `/approvals`, `/ledger`, `/tools`, `/docs`, `/free`, `/trust/[agent_id]`, `/protect/[slug]`, `/compare/agentgate-vs-enterprise`, `/changelog`
