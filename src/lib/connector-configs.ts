export type ConnectorId =
  | "antigravity"
  | "claude_code"
  | "opencode"
  | "cursor"
  | "claude_desktop"
  | "openai_ts"
  | "openai_py"
  | "gemini"
  | "curl";

export interface ConnectorSpec {
  id: ConnectorId;
  name: string;
  badge: string;
  filename: string;
  description: string;
  installSteps: string[];
  buildCode: (baseUrl: string, agentKey: string, model: string) => string;
}

export const CONNECTOR_SPECS: ConnectorSpec[] = [
  {
    id: "antigravity",
    name: "Antigravity",
    badge: "MCP Server",
    filename: "mcp_config.json",
    description: "Protects every tool call in Antigravity with Kill Switch, PII scrub, injection check & approval holds.",
    installSteps: [
      "Open ~/.gemini/config/mcp_config.json (or Antigravity MCP settings).",
      "Paste the JSON block below and reload MCP servers.",
      "Antigravity now calls agentgate_check_action before risky tools.",
    ],
    buildCode: (baseUrl, agentKey) =>
      JSON.stringify(
        {
          mcpServers: {
            "killlatch-firewall": {
              url: `${baseUrl}/api/v1/mcp`,
              headers: {
                "x-agentgate-id": agentKey,
              },
            },
          },
        },
        null,
        2
      ),
  },
  {
    id: "claude_code",
    name: "Claude Code",
    badge: "Native Messages",
    filename: "killlatch-claude-code.sh",
    description: "Routes Claude Code directly through /api/v1/messages with hard hourly/daily USD caps and outgoing tool_use holds.",
    installSteps: [
      "Set these two env vars before running claude in your terminal.",
      "Your own Anthropic API key passes straight through in memory (never saved).",
      "Every runaway edit loop stops at your RPM or USD ceiling.",
    ],
    buildCode: (baseUrl, agentKey) =>
      `export ANTHROPIC_BASE_URL="${baseUrl}/api"\nexport ANTHROPIC_CUSTOM_HEADERS="x-agentgate-id: ${agentKey}"\n\n# Start Claude Code protected by KillLatch:\nclaude`,
  },
  {
    id: "opencode",
    name: "OpenCode",
    badge: "OpenAI + MCP",
    filename: "opencode.json",
    description: "Protects OpenCode coding sessions across OpenAI, DeepSeek, Groq, OpenRouter, and Claude models.",
    installSteps: [
      "Drop opencode.json into your project root.",
      "Export your provider key locally (e.g. OPENAI_API_KEY).",
      "KillLatch clamps max_tokens, scrubs secrets & halts loops.",
    ],
    buildCode: (baseUrl, agentKey, model) =>
      JSON.stringify(
        {
          $schema: "https://opencode.ai/config.json",
          provider: {
            killlatch: {
              npm: "@ai-sdk/openai-compatible",
              name: "KillLatch Firewall",
              options: {
                baseURL: `${baseUrl}/api/v1`,
                headers: {
                  "x-agentgate-id": agentKey,
                },
              },
              models: {
                [model || "gpt-4o-mini"]: {
                  name: `${model || "gpt-4o-mini"} (Protected)`,
                },
              },
            },
          },
          mcp: {
            "killlatch-guard": {
              type: "remote",
              url: `${baseUrl}/api/v1/mcp`,
              headers: {
                "x-agentgate-id": agentKey,
              },
            },
          },
        },
        null,
        2
      ),
  },
  {
    id: "cursor",
    name: "Cursor / Windsurf",
    badge: "MCP + Guard",
    filename: "mcp.json",
    description: "Drop-in MCP shield for Cursor (.cursor/mcp.json) and Windsurf agent mode.",
    installSteps: [
      "Save as .cursor/mcp.json in your workspace.",
      "Enable killlatch-firewall under Cursor Settings → MCP.",
      "All delete_, drop_table, and transfer_ calls wait in Approvals.",
    ],
    buildCode: (baseUrl, agentKey) =>
      JSON.stringify(
        {
          mcpServers: {
            "killlatch-firewall": {
              url: `${baseUrl}/api/v1/mcp`,
              headers: {
                "x-agentgate-id": agentKey,
              },
            },
          },
        },
        null,
        2
      ),
  },
  {
    id: "claude_desktop",
    name: "Claude Desktop",
    badge: "MCP Remote",
    filename: "claude_desktop_config.json",
    description: "Adds PII redaction, budget checks, and prompt verification inside Claude Desktop.",
    installSteps: [
      "Open Claude Desktop → Settings → Developer → Edit Config.",
      "Merge the mcpServers entry below and restart Claude Desktop.",
    ],
    buildCode: (baseUrl, agentKey) =>
      JSON.stringify(
        {
          mcpServers: {
            "killlatch-firewall": {
              url: `${baseUrl}/api/v1/mcp`,
              headers: {
                "x-agentgate-id": agentKey,
              },
            },
          },
        },
        null,
        2
      ),
  },
  {
    id: "openai_ts",
    name: "OpenAI SDK (TS)",
    badge: "1-Line Swap",
    filename: "killlatch-client.ts",
    description: "Works with OpenAI, OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Fireworks & Ollama.",
    installSteps: [
      "Change only baseURL and add x-agentgate-id header.",
      "Your API key stays in your server env and is never logged.",
    ],
    buildCode: (baseUrl, agentKey, model) =>
      `import OpenAI from "openai";\n\nconst client = new OpenAI({\n  apiKey: process.env.OPENAI_API_KEY,\n  baseURL: "${baseUrl}/api/v1",\n  defaultHeaders: {\n    "x-agentgate-id": "${agentKey}",\n  },\n});\n\nconst res = await client.chat.completions.create({\n  model: "${model || "gpt-4o-mini"}",\n  messages: [{ role: "user", content: "Hello safely!" }],\n});`,
  },
  {
    id: "openai_py",
    name: "Python SDK",
    badge: "CrewAI / LangGraph",
    filename: "killlatch_client.py",
    description: "Works with OpenAI Python SDK, LangChain, LangGraph, CrewAI, AutoGen, and LiteLLM.",
    installSteps: [
      "Pass base_url and default_headers to OpenAI(...).",
      "Check X-Protected-By & X-KillLatch-Shield headers on every reply.",
    ],
    buildCode: (baseUrl, agentKey, model) =>
      `import os\nfrom openai import OpenAI\n\nclient = OpenAI(\n    api_key=os.environ["OPENAI_API_KEY"],\n    base_url="${baseUrl}/api/v1",\n    default_headers={"x-agentgate-id": "${agentKey}"},\n)\n\nresp = client.chat.completions.create(\n    model="${model || "gpt-4o-mini"}",\n    messages=[{"role": "user", "content": "Hello safely!"}],\n)\nprint(resp.choices[0].message.content)`,
  },
  {
    id: "gemini",
    name: "Gemini v1beta",
    badge: "Google ADK",
    filename: "killlatch-gemini.sh",
    description: "Native Google Gemini generateContent proxy with functionCall interception.",
    installSteps: [
      "Point your Gemini REST base URL to /api/v1beta/models/...",
      "Pass your own x-goog-api-key + x-agentgate-id headers.",
    ],
    buildCode: (baseUrl, agentKey, model) =>
      `curl -X POST "${baseUrl}/api/v1beta/models/${model || "gemini-2.5-flash"}:generateContent" \\\n  -H "Content-Type: application/json" \\\n  -H "x-goog-api-key: $GEMINI_API_KEY" \\\n  -H "x-agentgate-id: ${agentKey}" \\\n  -d '{"contents":[{"parts":[{"text":"Summarize safely"}]}]}'`,
  },
  {
    id: "curl",
    name: "REST Guard (Any)",
    badge: "n8n / Zapier / Go",
    filename: "killlatch-guard.sh",
    description: "Call before ANY database write, refund, email, or external tool action from any language.",
    installSteps: [
      "POST tool_name and content before running sensitive actions.",
      "If allowed=false, stop execution and wait for Approval in dashboard.",
    ],
    buildCode: (baseUrl, agentKey) =>
      `curl -X POST "${baseUrl}/api/v1/guard" \\\n  -H "Content-Type: application/json" \\\n  -H "x-agentgate-id: ${agentKey}" \\\n  -d '{"tool_name":"refund_invoice","content":"Email user@example.com for order #42"}'`,
  },
];
