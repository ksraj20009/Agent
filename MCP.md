# KillLatch MCP Server (v6.0)

KillLatch ships a **Streamable HTTP JSON-RPC 2.0 MCP server** at:

```
POST https://<your-domain>/api/v1/mcp
GET  https://<your-domain>/api/v1/mcp   (health & tool discovery)
```

Authenticate every tool call with **one header** (or query parameter for clients without custom headers):
- Header: `x-agentgate-id: ag_live_YOUR_AGENT_KEY`
- Query fallback: `?agent_id=ag_live_YOUR_AGENT_KEY`

---

## 5 Built-In MCP Tools

| Tool Name | Purpose |
| :--- | :--- |
| `agentgate_check_action` | Run **before** any risky tool, shell command, payment, refund, or DB mutation. Enforces Kill Switch, RPM loop cap, hourly/daily USD caps, **Secret Leak Blocker**, **Prompt Injection Shield (+ Base64)**, **Custom Regex Rules**, **Deny-by-Default allow-list**, and queues blocked actions in `/approvals`. |
| `agentgate_check_budget` | Non-consuming check of live kill-switch state, remaining RPM headroom, hourly spend, daily USD cap, and estimated dollars saved. |
| `agentgate_redact_pii` | Scrubs emails, phones, SSNs, credit cards, Aadhaar, PAN, and API keys before passing text to external tools or LLMs. |
| `agentgate_verify_prompt` | Scans untrusted user/web text for prompt injection, Base64-obfuscated jailbreaks, secret leaks, SQLi, or destructive shell commands. |
| `agentgate_scan_secret` | Detects exposed `sk-`, `sk-ant-`, `ghp_`, `AIza`, `AKIA`, `sk/rk_live_`, `xox*`, and `sbp_` keys before committing or sending text. |

---

## Copy-Paste Client Configs

### 1. Antigravity / Cursor / Claude Desktop (`mcp_config.json`)
```json
{
  "mcpServers": {
    "killlatch": {
      "url": "https://<your-domain>/api/v1/mcp",
      "headers": {
        "x-agentgate-id": "ag_live_YOUR_AGENT_KEY"
      }
    }
  }
}
```

### 2. Claude Code CLI
```bash
claude mcp add --transport http killlatch https://<your-domain>/api/v1/mcp \
  --header "x-agentgate-id: ag_live_YOUR_AGENT_KEY"
```

### 3. OpenCode (`opencode.json`)
```json
{
  "mcp": {
    "killlatch": {
      "type": "remote",
      "url": "https://<your-domain>/api/v1/mcp",
      "headers": {
        "x-agentgate-id": "ag_live_YOUR_AGENT_KEY"
      }
    }
  }
}
```

### 4. Quick cURL Test
```bash
# List tools
curl -X POST https://<your-domain>/api/v1/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'

# Scan a prompt for secrets
curl -X POST https://<your-domain>/api/v1/mcp \
  -H "Content-Type: application/json" \
  -H "x-agentgate-id: ag_live_YOUR_AGENT_KEY" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"agentgate_scan_secret","arguments":{"text":"key=ghp_1234567890abcdefghijklmnop"}}}'
```

---

## Protocol Details
- **Transport:** `streamable-http` (`POST` JSON-RPC 2.0, `OPTIONS` CORS preflight enabled)
- **MCP Protocol Version:** `2025-03-26`
- **Headers on every response:** `X-Protected-By: KillLatch-Firewall`, `X-AgentGate-Status: ALLOWED|BLOCKED`, `X-AgentGate-Spend-USD`
- **Zero key storage:** KillLatch never stores upstream LLM keys or raw secret leaks in Postgres.
