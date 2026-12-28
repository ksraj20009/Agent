---
title: "KillLatch Engineering Digest (2026-W53): 18 Built-In Rules & Recent Fixes"
published: false
canonical_url: https://killlatch.vercel.app/changelog
tags: ai, security, mcp, opensource
---

<!-- HUMAN REVIEW REQUIRED: Edit with specific examples, benchmarks, or screenshots before publishing. -->

## What Changed Recently

- merge(v7): integrate Workflows Studio & OAuth/OTP/Reset into KillLatch with SSRF/BYOK/agent_key hardening (0ecd991)
- feat(launch): rebrand to KillLatch, harden security (C1/H1-H5), redesign UI/UX, add SEO/GEO & $0 launch kits (f6e8521)
- feat(v7): AgentWall rename, Multi-Agent Workflows Studio, OAuth/OTP/Reset login recovery & Stitch prompts (48fd1ee)
- feat(v6.1): Auth Firewall, zero-dep CLI, polished product copy & Gemini demo video prompt pack (b9777bb)
- feat(mcp): upgrade MCP server to v6 with secret scanning, custom rules, deny-by-default & MCP.md guide (f8fd13c)
- feat(v6): Master Overhaul — Obsidian/Orange/White UI, 10 pages, proxy v6 shields/cache/fallback, tools hub & SEO (9748b7f)
- feat(v5): Pricing, Security, Status, Privacy, Terms, OG card, PWA manifest, Badge API, Savings Calculator, Policy Import & vercel.json voice fix (0dc770f)
- feat(v4): White & Blaze Orange rebrand, Connectors Hub, Compare Lab, EnvGuard, Live Mini-Sandbox, 12 templates & 49s HD demo (f8891b9)
- feat(v3): AgentWall Context Pilot, CodeWall reviewer, MV3 extension, /guide & HD demo video (3b885b1)
- feat: upgrade AgentGate to Universal v2 (14 LLMs, Anthropic, Gemini, Responses, Antigravity MCP, REST guard, congestion caps, shields, webhooks, blueprints, analytics, audit trail) (47105c3)

## Highlight an Attack Pattern or Protection Recipe

- Pick one real rule from `src/lib/security-shields.ts` (18 injection/exfiltration patterns + Base64 decoding).
- Link to one integration guide (https://killlatch.vercel.app/protect/openai, https://killlatch.vercel.app/protect/mcp, etc.).
- Keep claims strictly honest: exact SHA-256 cache, deterministic regex checks, $0 BYOK pass-through.
