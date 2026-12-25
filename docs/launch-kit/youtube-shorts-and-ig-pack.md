# YouTube Shorts, Reels & Instagram Pack ($0 Production)

> **Verified Dec 2026 API Reality:**
> - **YouTube Data API v3 ($0 — HUGE 2026 unlock):** **100 `videos.insert` uploads/day** (1 unit each, dedicated bucket since June 1, 2026 — replaced the old 6/day / 1,600-unit cap). **Nov 2, 2026 Google reversal:** unverified API projects are **no longer forced into private viewing mode**. *Caveat:* GCP OAuth apps left in "Testing" mode expire refresh tokens after **7 days** — publish the OAuth consent screen or upload manually via YouTube Studio.
> - **Instagram Graph API ($0, heavy gate):** Requires **Business or Creator account + Meta App + ~15-day App Review + Business Verification** (100 posts/24h, public JPEG/video URLs). Personal accounts have **no API** (Basic Display closed). **Recommendation:** Export assets locally and post Reels/carousels manually first!

---

## 1. Repurpose Your Existing 49s Demo Video at $0 (FFmpeg)

> **Security gate FIRST:** Visually watch `public/killlatch-demo.webm` (or renamed `public/agentgate-demo.webm` after M2) frame-by-frame to confirm zero real emails, API keys, Supabase refs, or private browser tabs appear before slicing or uploading!

Once visually cleared, slice crisp 9:16 vertical Shorts/Reels (`1080×1920`) locally with free `ffmpeg`:

```bash
# Replace INPUT with public/agentgate-demo.webm (or killlatch-demo.webm)
INPUT="public/killlatch-demo.webm"

# Clip 1: 0s–28s (crop center to 9:16 with blurred obsidian backdrop)
ffmpeg -i "$INPUT" -ss 0 -t 28 \
  -vf "split[bg][fg];[bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=20:5[b];[fg]scale=1080:-2[f];[b][f]overlay=(W-w)/2:(H-h)/2" \
  -c:v libx264 -preset fast -crf 23 -c:a aac -b:a 128k \
  short-01-overview.mp4

# Clip 2: 20s–48s (focus on shield block + MCP/tools)
ffmpeg -i "$INPUT" -ss 20 -t 28 \
  -vf "split[bg][fg];[bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=20:5[b];[fg]scale=1080:-2[f];[b][f]overlay=(W-w)/2:(H-h)/2" \
  -c:v libx264 -preset fast -crf 23 -c:a aac -b:a 128k \
  short-02-guards.mp4
```

*(Also see root [`GEMINI_DEMO_PROMPT.md`](../../GEMINI_DEMO_PROMPT.md) for generating fresh scenes using your existing Gemini access.)*

---

## 2. Three 30–40s Short / Reel Scripts (Zero Hype)

### Short 1 — "The 2 AM AI Agent Loop Fix"
- **0–3s (Hook text on screen):** `Your AI agent retry loop has no brakes.`
- **3–12s (Visual):** Show homepage playground `loop` preset hitting `HTTP 429 AGENTGATE_LOOP_DETECTED` — add subtle corner caption: *"Simulated demo preset"*.
- **12–24s (Visual):** Zoom into the 1-line `baseURL` swap (`https://killlatch.vercel.app/api/v1` + `x-agentgate-id`).
- **24–32s (CTA):** `"Free loop cost calculator — zero login — at killlatch.vercel.app/tools."`
- **Pinned caption / description:** Honest disclosure that it's BYOK pass-through bounded by Vercel/Supabase Hobby quotas.

### Short 2 — "Stop Pasting `sk-` Keys Into LLM Prompts"
- **0–3s (Hook):** `What happens if an agent leaks an API key inside a prompt?`
- **3–14s (Visual):** Paste a **synthetic** key (`sk-proj-9988...` dummy) into `/tools` PII/Secret Scrubber → show instant catch (`openai_key` / `HTTP 403 AGENTGATE_SECRET_LEAK_BLOCKED`).
- **14–26s (Visual):** Explain 8+ secret patterns + 7 PII categories scrubbed deterministically before upstream forwarding.
- **26–35s (CTA):** `"Test it free in your browser — nothing leaves your device on /tools."`

### Short 3 — "Add a Firewall to Claude Code / Cursor via MCP"
- **0–3s (Hook):** `Give your coding agent a pre-flight check before risky tool calls.`
- **3–15s (Visual):** Show the 6-line JSON snippet pointing to `/api/v1/mcp` (`streamable-http`, protocol `2025-03-26`).
- **15–28s (Visual):** List the 5 tools on screen: `check_action`, `check_budget`, `redact_pii`, `verify_prompt`, `scan_secret`.
- **28–38s (CTA):** `"Copy-paste config at killlatch.vercel.app/docs#mcp"`

---

## 3. Instagram Carousel Outline (6 Slides — Build in Free Canva / Figma / `next/og`)

Use the redesign palette: **Obsidian `#09090b`**, **Surface `#111114`**, **Signal Orange `#ff5a1f`**, **Inter + JetBrains Mono**, `1080×1350` portrait:

1. **Slide 1 (Cover):** *"5 ways an autonomous AI agent breaks production (and $0 fixes)."*
2. **Slide 2:** **Runaway Loops** → RPM limit + hourly/daily USD cap (`HTTP 429`).
3. **Slide 3:** **Secret Leaks** → Block 8+ key formats before prompts leave the proxy (`HTTP 403`).
4. **Slide 4:** **Prompt Injections (+ Base64)** → 14 deterministic regex rules + Base64 chunk decode.
5. **Slide 5:** **Risky Tool Calls** → MCP `agentgate_check_action` + `/approvals` human queue.
6. **Slide 6 (CTA):** *"9 free no-login tools + 1-line BYOK proxy -> killlatch.vercel.app/tools"*. *(Caption includes honest disclaimer: deterministic rules, hobby quotas, unrelated to Rivets Software desktop KillLatch.)*

---

## 4. YouTube SEO Metadata Defaults
- **Tags:** `ai agents`, `llm firewall`, `openai api cost`, `mcp server`, `claude code`, `prompt injection`, `crewai`, `langchain`, `byok`
- **Category:** Science & Technology (`28`)
- **Disclosure:** Enable "No altered/synthetic realistic content" accurately per YouTube policy if recording real screen captures; disclose if using AI voiceover/Gemini clips.
