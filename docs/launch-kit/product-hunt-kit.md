# Product Hunt Launch Kit (Hold Until Week 6+)

> **Timing Rule:** Do **NOT** launch on Product Hunt on day 1. Ship `Show HN`, Official MCP Registry, and Dev.to first — then launch on Product Hunt once you have **3+ real developer quotes/issues**, a finalized brand name/subdomain (ideally cleaner than `killlatch.vercel.app`), and live verified traffic screenshots (zero zeros, zero mock stats!).

*(Cost: **$0**, manual submission only.)*

---

## Core Listing Copy (Length-Checked)

- **Name:** `KillLatch` *(or final renamed brand / `KillLatch Proxy`)*
- **Tagline (57 chars — PH max 60):** `Free BYOK firewall, kill-switch & MCP guard for AI agents`
- **Topics:** `Developer Tools`, `Artificial Intelligence`, `Open Source`, `Privacy`
- **Pricing Model:** `Free` (`$0 software cost, BYOK pass-through`)
- **Links:**
  - Website: `https://killlatch.vercel.app`
  - Repo: `https://github.com/ksraj20009/Agent` *(once public)*
  - Free Tools: `https://killlatch.vercel.app/tools`

### Description (248 chars — PH max 260)
```text
Stop runaway AI bills, leaked API keys, and prompt injections in one line. Drop-in BYOK HTTP proxy + Streamable HTTP MCP server (5 tools) + 9 free browser tools. 14 injection regex rules, 8+ secret checks, 7 PII redactors & hard USD caps. $0 stack.
```

---

## Maker First Comment Draft

```text
Hey Product Hunt!

I built KillLatch because giving autonomous agents access to paid LLM keys and tool calls still feels terrifying for solo devs and small teams — and in 2026, three major gateways (Helicone, Portkey, OpenRouter) all went through acquisitions or maintenance transitions.

Drop in one baseURL + x-agentgate-id header and you get:
• Kill switch (HTTP 403), RPM loop cap & hourly/daily USD caps (HTTP 429)
• 14 built-in prompt injection regex rules + Base64 chunk decoding
• 8+ secret leak detectors & 7 PII redaction categories
• SHA-256 exact response cache (not semantic) + auto-fallback routing
• Streamable HTTP MCP server (2025-03-26, 5 guard tools)
• 9 no-login browser utilities at /tools

What we deliberately keep honest:
• Upstream API keys pass through in memory only — never stored in Postgres.
• Deterministic regex rules (not an ML judge) — fast, inspectable, $0.
• Bounded by your Vercel/Supabase Hobby quotas, and self-hostable anytime.
• Unrelated to Rivets Software's desktop KillLatch app.

[INSERT 2–3 REAL USER QUOTES OR GITHUB PR/ISSUE WINS FROM WEEKS 1–5 HERE — NEVER FABRICATE.]

Happy to answer any technical or architecture questions all day!
```

---

## Visual Gallery Checklist (`1270×760` PNGs — All Free in Figma / `next/og`)
1. **Slide 1:** Hero + 1-line `baseURL` diff (Obsidian `#09090b` + Signal Orange `#ff5a1f`)
2. **Slide 2:** Live Playground catching a synthetic secret leak + Base64 injection (clearly label `loop` preset if shown!)
3. **Slide 3:** 9 Browser-Local Tools (`/tools`) grid
4. **Slide 4:** MCP v`2025-03-26` config + 5 guard tools diagram
5. **Slide 5:** Share Catch 1200×630 PNG & opt-in `/trust/[slug]` SVG badge
6. **Optional Video:** Re-cut 45s demo video (visually inspected clean first!)

## Launch-Day Checklist (Zero Spam)
- [ ] Schedule launch at `00:01 PT` (Tue–Thu generally highest dev traffic).
- [ ] Never buy upvotes, DM cold strangers asking for upvotes, or run vote-exchange groups (PH strips votes & penalizes).
- [ ] Share a single honest launch note on Bluesky, Mastodon, LinkedIn, Discord, and Telegram.
- [ ] Respond personally to every comment within 1–2 hours.
