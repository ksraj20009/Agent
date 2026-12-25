# Hacker News `Show HN` Launch Pack (Manual Submission ONLY)

> **Wait until:** (1) [`security-public-readiness-checklist.md`](./security-public-readiness-checklist.md) is 100% checked and repo is public, (2) live `/sitemap.xml` and `og:image` point to the canonical domain (zero `agentwall.vercel.app`), and (3) brand naming decision is finalized.
>
> **Rules:** Never use automated posting, voting rings, or AI-generated hype replies. Post manually from your personal account and answer every technical comment transparently.

---

## Title Options (80-char HN limit, Zero Hype)

1. **Recommended (72 chars):** `Show HN: AgentGate – Free BYOK runtime firewall, kill-switch & MCP guard`
2. **Helicone-angle (73 chars):** `Show HN: Lightweight BYOK LLM firewall & kill-switch (1-line proxy + MCP)`
3. **Builder-angle (69 chars):** `Show HN: Open-stack kill-switch, budget cap and secret blocker for AI`

*(If using Option A disambiguation for Rivets Software, append `Cloud` or `Proxy` to stay distinct — e.g., `Show HN: AgentGate Proxy – ...`.)*

**URL:** `https://killlatch.vercel.app` (or your updated clean `*.vercel.app` / custom domain)

---

## Draft Founder First Comment (Calm, Technical, Honest)

```text
Hi HN — I built AgentGate, a lightweight BYOK runtime firewall, kill-switch, and MCP server for AI agents, designed to run on a $0 core stack (Next.js 16 + Supabase free tier + Vercel Hobby).

With Helicone entering maintenance mode and both Portkey (Palo Alto Networks) and OpenRouter (Stripe) undergoing 2026 acquisitions, I wanted a simple, independent HTTP proxy you can drop in front of an OpenAI/Anthropic/Gemini/LangChain/CrewAI/AutoGen call with one line:

  baseURL: "https://killlatch.vercel.app/api/v1"
  header:  x-agentgate-id: ag_live_YOUR_AGENT_KEY

What it actually does (no ML hype, deterministic checks):
- Kill switch (HTTP 403), RPM loop guard + hourly/daily USD caps (HTTP 429), and auto-downgrade at 80% spend
- 14 built-in prompt injection regex rules + Base64 chunk decoding (up to 6 chunks)
- Secret leak detector (8+ key patterns) & 7-category PII redactor
- SHA-256 exact response cache (NOT semantic caching) + auto-fallback routing
- Streamable HTTP MCP server (protocol 2025-03-26, 5 tools) + 9 client-side tools on /tools (no login)
- Pass-through BYOK: upstream provider API keys stay in memory only and are not stored in Postgres

Honest caveats / what this is NOT:
- It uses deterministic regex checks (sub-millisecond, predictable), not a trained classifier — determined adversarial paraphrases still need least-privilege tools and human approvals.
- It is bounded by your Vercel/Supabase Hobby quotas (serverless maxDuration 60s), not an SLA-backed enterprise gateway.
- The homepage playground's `loop` preset is simulated so visitors can see HTTP 429 without burning quota; `injection`, `secret`, and `custom` run the real shield functions.
- The zero-dep CLI (`node cli/agentgate.mjs`) and MV3 Chrome extension are in the repo, not yet published to npm or the Chrome Web Store.
- Unrelated to Rivets Software's desktop AgentGate app for macOS/Windows hooks.

Repo: https://github.com/ksraj20009/Agent
Free no-login tools: https://killlatch.vercel.app/tools

Would love blunt feedback from anyone running autonomous agents or MCP servers — especially on regex gaps, Supabase RLS design, and whether the threat model holds up.
```

---

## Tough HN Questions — Pre-Verified Answers

- **"How is this different from LiteLLM?"**
  LiteLLM is awesome if you're already running Docker/K8s and want 140+ providers. This targets a lighter slot: 14 presets + 6 protocols + inline regex/PII/secret shields + MCP v`2025-03-26` + `/approvals` queue + browser tools deployable straight onto Vercel/Railway + Supabase free tier.
- **"Why deterministic regex instead of Llama Guard?"**
  Because Llama Guard adds GPU hosting cost, latency, and complexity, violating the $0 constraint. Regex rules are instant, debuggable, auditable, and zero-cost — they catch accidental key pastes, classic overrides, Base64 wrappers, and destructive shell/SQL patterns cleanly while keeping human approvals for high-risk tool actions.
- **"Are my OpenAI/Anthropic keys safe?"**
  Keys pass through in memory (`Authorization`, `x-api-key`, `x-goog-api-key`) and are never saved in Postgres. Cross-provider fallback strips primary provider credentials so your OpenAI key is never sent to a different provider. Better yet, self-host it on your own Vercel + Supabase account if you don't want to trust any hosted proxy.
- **"Didn't Rivets Software already use the name AgentGate?"**
  Yes — explicitly disclosed. Theirs is a paid desktop binary ($79–$1,499/yr) for local coding-agent hooks; ours is a web/HTTP proxy + MCP server. Open to renaming if it creates real confusion.
- **"Why is `package.json` `"private": true`?"**
  Because it's a Next.js app first and we haven't published the CLI to npm yet — run `node cli/agentgate.mjs` directly from the repo.
