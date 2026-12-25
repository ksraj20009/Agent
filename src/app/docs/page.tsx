import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { ArrowRight, Terminal } from "lucide-react";

export const metadata: Metadata = {
  title: "1-Line Integration Docs — AgentWall",
  description: "Drop-in proxy guides for OpenAI SDK, Python, cURL, LangChain, CrewAI, AutoGen, Vercel AI SDK, Groq, OpenRouter, DeepSeek, MCP, Claude Code, Go & PHP.",
};

const GUIDES = [
  {
    id: "openai-sdk",
    title: "OpenAI SDK (Node.js / TypeScript)",
    code: `import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://your-domain/api/v1",
  defaultHeaders: { "x-agentgate-id": "ag_live_YOUR_AGENT_KEY" },
});`,
  },
  {
    id: "python",
    title: "Python (openai / httpx)",
    code: `from openai import OpenAI

client = OpenAI(
    api_key="sk-...",
    base_url="https://your-domain/api/v1",
    default_headers={"x-agentgate-id": "ag_live_YOUR_AGENT_KEY"},
)`,
  },
  {
    id: "curl",
    title: "cURL (Direct Test)",
    code: `curl -X POST "https://your-domain/api/v1/chat/completions" \\
  -H "Authorization: Bearer $OPENAI_API_KEY" \\
  -H "x-agentgate-id: ag_live_YOUR_AGENT_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"Hi"}]}'`,
  },
  {
    id: "langchain",
    title: "LangChain",
    code: `import { ChatOpenAI } from "@langchain/openai";

const llm = new ChatOpenAI({
  model: "gpt-4o-mini",
  configuration: {
    baseURL: "https://your-domain/api/v1",
    defaultHeaders: { "x-agentgate-id": "ag_live_YOUR_AGENT_KEY" },
  },
});`,
  },
  {
    id: "crewai",
    title: "CrewAI",
    code: `from crewai import LLM

llm = LLM(
    model="openai/gpt-4o-mini",
    base_url="https://your-domain/api/v1",
    extra_headers={"x-agentgate-id": "ag_live_YOUR_AGENT_KEY"},
)`,
  },
  {
    id: "autogen",
    title: "AutoGen",
    code: `config_list = [{
    "model": "gpt-4o-mini",
    "api_key": "sk-...",
    "base_url": "https://your-domain/api/v1",
    "default_headers": {"x-agentgate-id": "ag_live_YOUR_AGENT_KEY"},
}]`,
  },
  {
    id: "vercel-ai-sdk",
    title: "Vercel AI SDK",
    code: `import { createOpenAI } from "@ai-sdk/openai";

const openai = createOpenAI({
  baseURL: "https://your-domain/api/v1",
  headers: { "x-agentgate-id": "ag_live_YOUR_AGENT_KEY" },
});`,
  },
  {
    id: "mcp",
    title: "Antigravity / Claude Code / Cursor MCP",
    code: `{
  "mcpServers": {
    "agentgate": {
      "url": "https://your-domain/api/v1/mcp",
      "headers": { "x-agentgate-id": "ag_live_YOUR_AGENT_KEY" }
    }
  }
}`,
  },
  {
    id: "groq-openrouter-deepseek",
    title: "Groq, OpenRouter & DeepSeek",
    code: `// Select Groq, OpenRouter, or DeepSeek in /agents!
// Keep the exact same 1-line baseURL and pass your provider key:
// Groq:       gsk_...
// OpenRouter: sk-or-v1-...
// DeepSeek:   sk-...`,
  },
  {
    id: "go-php",
    title: "Go & PHP",
    code: `// Go: cfg := openai.DefaultConfig(key); cfg.BaseURL = "https://your-domain/api/v1"
// PHP: $client = OpenAI::factory()->withBaseUri('https://your-domain/api/v1')
//      ->withHttpHeader('x-agentgate-id', 'ag_live_...')->make();`,
  },
];

const ERROR_CODES = [
  { code: "AGENTGATE_KILL_SWITCH_ACTIVE", status: "403", meaning: "Global Master or per-agent Kill Switch is toggled ON." },
  { code: "AGENTGATE_LOOP_DETECTED", status: "429", meaning: "Requests exceeded the agent's max RPM loop limit." },
  { code: "AGENTGATE_HOURLY_RATE_EXCEEDED", status: "429", meaning: "Hourly velocity USD spend cap reached." },
  { code: "AGENTGATE_BUDGET_EXCEEDED", status: "429", meaning: "Hard daily USD spend cap reached." },
  { code: "AGENTGATE_SECRET_LEAK_BLOCKED", status: "403", meaning: "Prompt contained an exposed API key or token." },
  { code: "AGENTGATE_INJECTION_DETECTED", status: "403", meaning: "Prompt injection, SQLi, shell, or Base64 jailbreak detected." },
  { code: "AGENTGATE_TOOL_HELD_FOR_APPROVAL", status: "403", meaning: "High-risk tool call or deny-by-default block queued in /approvals." },
  { code: "AGENTGATE_CUSTOM_RULE_BLOCKED", status: "403", meaning: "Matched one of your custom regex/keyword rules." },
];

export default function DocsPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <SiteHeader active="/docs" />
      <main className="flex-1 mx-auto max-w-5xl w-full safe-x py-10 space-y-8">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand/12 px-3 py-0.5 text-[10px] font-mono font-bold uppercase text-brand">
            <Terminal className="w-3 h-3" /> 1-Line Integration Docs
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-ink">
            Connect any AI stack in 30 seconds
          </h1>
          <p className="text-sm text-ink-muted max-w-2xl">
            Replace your provider <code className="font-mono text-brand">baseURL</code> and pass <code className="font-mono text-brand">x-agentgate-id</code>. Every response includes <code className="font-mono">X-Protected-By: AgentWall-Firewall</code> and <code className="font-mono">X-AgentGate-Saved-USD</code>.
          </p>
        </div>

        <div className="grid gap-4">
          {GUIDES.map((g) => (
            <section key={g.id} id={g.id} className="glass-card rounded-2xl p-5 space-y-2.5 scroll-mt-24 min-w-0">
              <h2 className="text-base font-bold text-ink">{g.title}</h2>
              <pre className="terminal-box rounded-xl p-4 text-xs font-mono text-emerald-300 overflow-x-auto max-w-full">
                <code>{g.code}</code>
              </pre>
            </section>
          ))}
        </div>

        <section className="glass-card rounded-3xl p-6 space-y-4">
          <h2 className="text-xl font-black text-ink">Branded Error Codes Reference</h2>
          <div className="divide-y divide-line">
            {ERROR_CODES.map((e) => (
              <div key={e.code} id={e.code.toLowerCase()} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2 justify-between scroll-mt-24">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="rounded-md bg-crimson/15 border border-crimson/40 px-2 py-0.5 text-[11px] font-mono font-bold text-crimson">
                    HTTP {e.status}
                  </span>
                  <code className="text-xs font-mono font-bold text-brand">{e.code}</code>
                </div>
                <span className="text-xs text-ink-muted">{e.meaning}</span>
              </div>
            ))}
          </div>
        </section>

        <div className="flex justify-center">
          <Link href="/agents" className="inline-flex items-center gap-2 rounded-2xl btn-orange px-6 py-3 text-sm font-bold">
            Open Agent Studio to copy your key <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
