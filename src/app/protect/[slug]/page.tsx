import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";

const PROTECT_PAGES: Record<string, { name: string; headline: string; summary: string; snippet: string }> = {
  openai: {
    name: "OpenAI",
    headline: "Add a Kill Switch & Hard Budget Cap to OpenAI in 1 Line",
    summary: "Stop runaway GPT-4o retry storms, PII leaks, and prompt injections before a single cent leaves your OpenAI balance.",
    snippet: `const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, baseURL: "https://your-domain/api/v1", defaultHeaders: { "x-agentgate-id": "ag_live_..." } });`,
  },
  groq: {
    name: "Groq",
    headline: "Runtime Firewall & Secret Guard for Groq API",
    summary: "Because Groq runs blazingly fast, a rogue loop burns quota in seconds. Add RPM caps, exact caching & fallback routing.",
    snippet: `const groq = new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: "https://your-domain/api/v1", defaultHeaders: { "x-agentgate-id": "ag_live_..." } });`,
  },
  openrouter: {
    name: "OpenRouter",
    headline: "Protect 300+ OpenRouter Models With One Free Proxy",
    summary: "Track unified spend across free & paid OpenRouter models with hard daily USD caps and PII redaction.",
    snippet: `const client = new OpenAI({ apiKey: process.env.OPENROUTER_API_KEY, baseURL: "https://your-domain/api/v1", defaultHeaders: { "x-agentgate-id": "ag_live_..." } });`,
  },
  deepseek: {
    name: "DeepSeek",
    headline: "Cap DeepSeek Token Loops & Block Prompt Injections",
    summary: "Shield DeepSeek Chat and Reasoner calls with Base64 injection detection and automatic fallback routing.",
    snippet: `const ds = new OpenAI({ apiKey: process.env.DEEPSEEK_API_KEY, baseURL: "https://your-domain/api/v1", defaultHeaders: { "x-agentgate-id": "ag_live_..." } });`,
  },
  langchain: {
    name: "LangChain",
    headline: "1-Line Runtime Firewall for LangChain Agents",
    summary: "Intercept LangChain tool calls (`delete_`, `refund_`, `transfer_`) and freeze them in Pending Approvals.",
    snippet: `const llm = new ChatOpenAI({ model: "gpt-4o-mini", configuration: { baseURL: "https://your-domain/api/v1", defaultHeaders: { "x-agentgate-id": "ag_live_..." } } });`,
  },
  crewai: {
    name: "CrewAI",
    headline: "Stop CrewAI Multi-Agent Infinite Loops",
    summary: "Cap multi-agent chatter storms with strict RPM limits, hourly velocity stops, and a red Master Kill Switch.",
    snippet: `llm = LLM(model="openai/gpt-4o-mini", base_url="https://your-domain/api/v1", extra_headers={"x-agentgate-id": "ag_live_..."})`,
  },
  autogen: {
    name: "AutoGen",
    headline: "Budget Caps & Tool Approvals for AutoGen Teams",
    summary: "Keep autonomous AutoGen conversations from spiraling out of control with daily USD caps and shadow mode.",
    snippet: `config_list = [{"model": "gpt-4o-mini", "api_key": key, "base_url": "https://your-domain/api/v1", "default_headers": {"x-agentgate-id": "ag_live_..."}}]`,
  },
  "vercel-ai-sdk": {
    name: "Vercel AI SDK",
    headline: "Zero-Latency Guardrails for Vercel AI SDK",
    summary: "Stream SSE responses cleanly while blocking prompt injections, exposed API keys, and unsafe tool outputs.",
    snippet: `const openai = createOpenAI({ baseURL: "https://your-domain/api/v1", headers: { "x-agentgate-id": "ag_live_..." } });`,
  },
  mcp: {
    name: "MCP Servers",
    headline: "Deny-by-Default Tool Allow-Lists for MCP",
    summary: "Protect Antigravity, Claude Code, OpenCode, and Cursor MCP servers with human-in-the-loop approvals.",
    snippet: `{"mcpServers":{"agentgate":{"url":"https://your-domain/api/v1/mcp","headers":{"x-agentgate-id":"ag_live_..."}}}}`,
  },
};

export function generateStaticParams() {
  return Object.keys(PROTECT_PAGES).map((slug) => ({ slug }));
}

export default async function ProtectSlugPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const page = PROTECT_PAGES[slug];
  if (!page) notFound();

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <SiteHeader />
      <main className="flex-1 mx-auto max-w-4xl w-full safe-x py-12 space-y-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand/12 px-3 py-1 text-[11px] font-mono font-bold text-brand uppercase">
          <ShieldCheck className="w-3.5 h-3.5" /> Protect {page.name}
        </span>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-ink">{page.headline}</h1>
        <p className="text-base text-ink-muted">{page.summary}</p>
        <pre className="terminal-box rounded-2xl p-5 text-xs font-mono text-emerald-300 overflow-x-auto">
          <code>{page.snippet}</code>
        </pre>
        <div className="flex flex-wrap gap-2">
          {Object.entries(PROTECT_PAGES).map(([k, v]) => (
            <Link key={k} href={`/protect/${k}`} className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${k === slug ? "btn-orange border-brand" : "border-line bg-surface text-ink-muted hover:text-ink"}`}>
              {v.name}
            </Link>
          ))}
        </div>
        <Link href="/login?mode=signup" className="inline-flex items-center gap-2 rounded-2xl btn-orange px-6 py-3 text-sm font-bold">
          Protect {page.name} Free <ArrowRight className="w-4 h-4" />
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
