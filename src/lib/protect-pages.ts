import { SITE_URL } from "./site";

export interface ProtectPageSpec {
  name: string;
  headline: string;
  summary: string;
  snippet: string;
}

export const PROTECT_PAGES: Record<string, ProtectPageSpec> = {
  openai: {
    name: "OpenAI",
    headline: "Add a Kill Switch & Hard Budget Cap to OpenAI in 1 Line",
    summary:
      "Stop runaway GPT-4o retry storms, PII leaks, and prompt injections before a single cent leaves your OpenAI balance.",
    snippet: `const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, baseURL: "${SITE_URL}/api/v1", defaultHeaders: { "x-agentgate-id": "ag_live_..." } });`,
  },
  groq: {
    name: "Groq",
    headline: "Runtime Firewall & Secret Guard for Groq API",
    summary:
      "Because Groq runs blazingly fast, a rogue loop burns quota in seconds. Add RPM caps, exact caching & fallback routing.",
    snippet: `const groq = new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: "${SITE_URL}/api/v1", defaultHeaders: { "x-agentgate-id": "ag_live_..." } });`,
  },
  openrouter: {
    name: "OpenRouter",
    headline: "Protect 300+ OpenRouter Models With One Free Proxy",
    summary:
      "Track unified spend across free & paid OpenRouter models with hard daily USD caps and PII redaction.",
    snippet: `const client = new OpenAI({ apiKey: process.env.OPENROUTER_API_KEY, baseURL: "${SITE_URL}/api/v1", defaultHeaders: { "x-agentgate-id": "ag_live_..." } });`,
  },
  deepseek: {
    name: "DeepSeek",
    headline: "Cap DeepSeek Token Loops & Block Prompt Injections",
    summary:
      "Shield DeepSeek Chat and Reasoner calls with Base64 injection detection and automatic fallback routing.",
    snippet: `const ds = new OpenAI({ apiKey: process.env.DEEPSEEK_API_KEY, baseURL: "${SITE_URL}/api/v1", defaultHeaders: { "x-agentgate-id": "ag_live_..." } });`,
  },
  langchain: {
    name: "LangChain",
    headline: "1-Line Runtime Firewall for LangChain Agents",
    summary:
      "Intercept LangChain tool calls (`delete_`, `refund_`, `transfer_`) and freeze them in Pending Approvals.",
    snippet: `const llm = new ChatOpenAI({ model: "gpt-4o-mini", configuration: { baseURL: "${SITE_URL}/api/v1", defaultHeaders: { "x-agentgate-id": "ag_live_..." } } });`,
  },
  crewai: {
    name: "CrewAI",
    headline: "Stop CrewAI Multi-Agent Infinite Loops",
    summary:
      "Cap multi-agent chatter storms with strict RPM limits, hourly velocity stops, and a red Master Kill Switch.",
    snippet: `llm = LLM(model="openai/gpt-4o-mini", base_url="${SITE_URL}/api/v1", extra_headers={"x-agentgate-id": "ag_live_..."})`,
  },
  autogen: {
    name: "AutoGen",
    headline: "Budget Caps & Tool Approvals for AutoGen Teams",
    summary:
      "Keep autonomous AutoGen conversations from spiraling out of control with daily USD caps and shadow mode.",
    snippet: `config_list = [{"model": "gpt-4o-mini", "api_key": key, "base_url": "${SITE_URL}/api/v1", "default_headers": {"x-agentgate-id": "ag_live_..."}}]`,
  },
  "vercel-ai-sdk": {
    name: "Vercel AI SDK",
    headline: "Low-Overhead Guardrails for Vercel AI SDK",
    summary:
      "Stream SSE responses cleanly while blocking prompt injections, exposed API keys, and unsafe tool outputs.",
    snippet: `const openai = createOpenAI({ baseURL: "${SITE_URL}/api/v1", headers: { "x-agentgate-id": "ag_live_..." } });`,
  },
  mcp: {
    name: "MCP Servers",
    headline: "Deny-by-Default Tool Allow-Lists for MCP",
    summary:
      "Protect Antigravity, Claude Code, OpenCode, and Cursor MCP servers with human-in-the-loop approvals.",
    snippet: `{"mcpServers":{"killlatch":{"url":"${SITE_URL}/api/v1/mcp","headers":{"x-agentgate-id":"ag_live_..."}}}}`,
  },
};
