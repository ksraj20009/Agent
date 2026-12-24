# AgentGate v2 — Universal Runtime Firewall, Congestion Control & Kill-Switch for ANY AI Agent

AgentGate sits between **any LLM or agentic framework** (OpenAI, Anthropic Claude, Google Gemini, OpenRouter, Groq, DeepSeek, Mistral, xAI Grok, Together, Fireworks, Perplexity, Cerebras, Cohere, Ollama/vLLM/LiteLLM, **Antigravity / Cursor / Claude Desktop via MCP**, LangGraph, CrewAI, AutoGen, n8n, Zapier) and your API credits.

## Universal Endpoints

| Protocol | Endpoint | Compatible With |
| --- | --- | --- |
| OpenAI Chat Completions | `POST /api/v1/chat/completions` | OpenAI, OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Fireworks, Perplexity, Cerebras, Cohere, Ollama, vLLM |
| OpenAI Responses API | `POST /api/v1/responses` | OpenAI Agents SDK, Codex |
| Anthropic Native Messages | `POST /api/v1/messages` | Anthropic SDK, Claude Code, Claude Agent SDK |
| Google Gemini Native v1beta | `POST /api/v1beta/models/{model}:generateContent` | Gemini SDK, Google ADK, streaming |
| **MCP Firewall Server** | `POST /api/v1/mcp` | **Antigravity**, Cursor, Windsurf, Claude Desktop (`mcp_config.json`) |
| Universal REST Tool Guard | `POST /api/v1/guard` | LangGraph, CrewAI, AutoGen, n8n, Zapier, Make, Python/Go/Rust |
| Live Congestion & Budget Status | `GET /api/v1/status` | Self-throttling AI agents |

## Connect to Antigravity (`mcp_config.json`)

```json
{
  "mcpServers": {
    "agentgate-firewall": {
      "url": "https://<your-domain>/api/v1/mcp",
      "headers": {
        "x-agentgate-id": "ag_live_..."
      }
    }
  }
}
```

MCP Tools exposed: `agentgate_check_action`, `agentgate_check_budget`, `agentgate_redact_pii`, `agentgate_verify_prompt`.

## Security, Congestion & Payment-Rate Protections

- **Instant Kill Switch** (Master + per-agent): `403 AGENTGATE_KILL_SWITCH_ACTIVE`
- **Adaptive Congestion / Loop Limiter**: Atomic Postgres 1-minute bucket with `strict` or `burst_grace` (+25%) mode + `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `Retry-After`
- **Hourly Spend Velocity Cap (`$/hr`)**: Halts sudden payment spikes (`429 AGENTGATE_HOURLY_RATE_EXCEEDED`)
- **Hard Daily USD Budget Cap (`$/day`)**: `429 AGENTGATE_BUDGET_EXCEEDED` with custom per-agent pricing overrides
- **Max Output Token Clamp**: Caps runaway token generation per request
- **Prompt Injection & Secret Exfiltration Shield**: Blocks jailbreaks, system-prompt leaks, `process.env` dumps, `rm -rf`, `DROP TABLE` (`403 AGENTGATE_INJECTION_DETECTED`)
- **Automatic PII Redaction**: Optional per-agent masking of emails, SSNs, credit cards, phone numbers, and API keys before forwarding upstream
- **High-Risk Tool & Keyword Gate + Allowlist Override**: Queues blocked calls into **Pending Approvals** with optional audit decision notes
- **Slack / Discord / HMAC-SHA256 Webhook Alerts**: Real-time outbound alerts + one-tap test delivery
- **Reusable Policy Blueprints & Immutable Audit Trail**: Built-in templates (*Fintech*, *Coding/Antigravity*, *Support*, *Read-Only*) + CSV/JSON ledger exports
