# Official MCP Registry & Free Directories Kit ($0 Only)

> **Highest ROI at $0:** Because KillLatch already serves a real Streamable HTTP MCP endpoint (`https://killlatch.vercel.app/api/v1/mcp`, protocol `2025-03-26`, 5 tools), publishing to the **Official MCP Registry** lets downstream registries (PulseMCP, Glama, GitHub MCP Registry) and AI coding agents discover it automatically — **zero ad spend**.

> **Prerequisite Gate:** Complete [`security-public-readiness-checklist.md`](./security-public-readiness-checklist.md) and make `ksraj20009/Agent` public **before** submitting any directory entry or PR.

---

## 1. Official MCP Registry (`registry.modelcontextprotocol.io`) — Submit FIRST

We already prepared **`server.json`** in the repository root using schema `2025-12-11` (`io.github.ksraj20009/killlatch`, remote `streamable-http` only — no broken npm package reference since `package.json` is `"private": true`).

### Publish Steps (Once Repo Is Public & Endpoint Verified)
```bash
# 1. Confirm live MCP endpoint responds cleanly
curl -sS https://killlatch.vercel.app/api/v1/mcp

# 2. Validate server.json with mcp-publisher (install binary/brew per official quickstart)
# Docs: https://modelcontextprotocol.io/registry/quickstart
mcp-publisher validate

# 3. Authenticate GitHub namespace (io.github.ksraj20009/*) via device flow
mcp-publisher login github

# 4. Publish metadata record (upstream feeds PulseMCP, Glama, etc.!)
mcp-publisher publish
```
- **Verify:** `curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.ksraj20009"`
- **Note:** If you rename the brand or move domains before publishing (Option B in [`positioning-and-brand.md`](./positioning-and-brand.md)), update `server.json` `name`, `title`, `websiteUrl`, and `remotes[0].url` first!

---

## 2. Free MCP Directories (Submit Manually — All $0)

| Directory | Submission URL | Notes |
| :--- | :--- | :--- |
| **MCP.so** | `https://mcp.so/submit` | Free listing for remote MCP servers |
| **Glama** | `https://glama.ai/mcp/servers` | Syncs from Official Registry + direct submit |
| **Smithery** | `https://www.smithery.ai/` | Remote Streamable HTTP discovery (now part of Arcade) |
| **MCPServers.org** | `https://mcpservers.org/submit` | Backs `wong2/awesome-mcp-servers` — **submit on site, do NOT open PRs** |
| **Cursor Marketplace / LobeHub** | Official web portals | High-authority dev discovery listings |

---

## 3. Free GitHub Awesome-List Pull Requests (After Public + MIT Confirmed)

Submit clean, minimal, **single-line alphabetical PRs** (check each repo's `CONTRIBUTING.md` first — zero marketing adjectives!):

| Repository | Suggested Entry Line |
| :--- | :--- |
| `punkpeye/awesome-mcp-servers` | `- [ksraj20009/Agent](https://github.com/ksraj20009/Agent) - Runtime firewall, kill-switch, budget cap, PII redactor, secret leak blocker, and Streamable HTTP MCP server (5 guard tools, BYOK pass-through).` |
| `appcypher/awesome-mcp-servers` | Same factual 1-liner under Security / Guardrails |
| `TensorBlock/awesome-mcp-servers` | Follow repo's draft docs PR template |
| `HarnessMD/awesome-agent-capabilities` | List under Security / Runtime Guardrails |

---

## 4. Free AI Tool Directories ($0 Only)

| Directory | URL | Cost |
| :--- | :--- | :---: |
| **Future Tools** | `https://futuretools.io` | **$0** |
| **AIModels.fyi** | `https://aimodels.fyi` | **$0** |

## 5. Paid Directories — **SKIP AT $0 BUDGET**

Do **NOT** spend money on these:
- **There's An AI For That (`theresanaiforthat.com`):** **$49 one-time** ($437 w/ newsletter)
- **Toolify.ai (`toolify.ai`):** **$99**
- **Futurepedia (`futurepedia.io`):** Paid submission

---

## 6. Reusable Directory Copy Block (Strictly Factual)

- **Name:** `KillLatch` *(or chosen renamed brand / `KillLatch Proxy`)*
- **Short tagline (<= 80 chars):** `Free BYOK runtime firewall, kill-switch, PII redactor & MCP guard for AI agents`
- **Long description:**
  > Independent, open-stack runtime firewall and Streamable HTTP MCP server (`2025-03-26`, 5 tools) for AI agents. Swap one `baseURL` to add a global/per-agent kill switch (`HTTP 403`), RPM loop guards and daily USD caps (`HTTP 429`), 14 built-in prompt-injection regex rules (+ Base64 decoding), 8+ secret leak detectors, 7 PII redaction categories, SHA-256 exact response caching, and auto-fallback routing across 14 provider presets. Upstream API keys pass through in memory only and are never stored. Bounded by your Vercel/Supabase free-tier quotas. Includes 9 browser-local utilities at `/tools`.
- **Category / Tags:** `Security`, `Developer Tools`, `MCP`, `AI Agents`, `LLM Gateway`
- **Pricing:** `Free ($0 / BYOK pass-through)`
- **Endpoint:** `https://killlatch.vercel.app/api/v1/mcp`
- **Docs:** `https://killlatch.vercel.app/docs`
- **Website:** `https://killlatch.vercel.app`
- **GitHub:** `https://github.com/ksraj20009/Agent` *(once public)*
