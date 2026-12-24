import { SiteHeader, SiteFooter } from "@/components/site-chrome";

export const metadata = {
  title: "Privacy Policy — AgentWall",
  description: "Plain-English privacy policy covering zero API key storage, Supabase RLS, PII scrubbing, and Chrome Extension MV3 local-only storage.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh flex flex-col cyber-grid">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-4xl safe-x py-10 space-y-6 safe-bottom">
        <div className="space-y-2">
          <div className="text-[11px] font-mono font-bold uppercase text-[#C2410C]">Effective Date: December 24, 2026</div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-950">Privacy Policy</h1>
          <p className="text-sm text-slate-600">Plain-English explanation of what AgentWall collects, what it never touches, and how you control your data.</p>
        </div>

        <article className="glass-card rounded-3xl p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-extrabold text-slate-950">1. What We Never Collect or Store</h2>
            <ul className="list-disc list-inside space-y-1">
              <li><strong>LLM Provider API Keys:</strong> Passed through in server memory only to your chosen provider. Never written to Postgres, logs, or webhooks.</li>
              <li><strong>Browser Cookies &amp; Chat History:</strong> Our Chrome Extension MV3 requests only <code>storage</code> and <code>clipboardWrite</code>. It never reads ChatGPT, Claude, Gemini, or Perplexity cookies, sessions, passwords, or private chats.</li>
              <li><strong>Raw EnvGuard Files:</strong> <code>.env</code> scans and the public homepage Mini-Sandbox execute 100% client-side in your browser.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-extrabold text-slate-950">2. What Is Stored When You Create an Account</h2>
            <p>Stored privately inside Supabase Postgres protected by Row Level Security (only your authenticated user ID can access your rows):</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Your email address (Supabase Auth session cookies).</li>
              <li>Agent profiles, rate limits, USD budgets, blocked-tool rules, webhook URLs, and policy templates.</li>
              <li>Request telemetry (status, model, token counts, estimated USD cost, latency, and redacted summaries).</li>
              <li>Optional Context Vault notes, prompt history, goal queues, and redacted CodeWall review reports.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-extrabold text-slate-950">3. Data Deletion &amp; Portability</h2>
            <p>You can delete any agent, prompt, goal, or code review directly in the dashboard at any time. Deleting your account in Supabase cascades and permanently removes all rows across all 14 tables. You can export your ledger (CSV/JSON) and agent policies (JSON) anytime.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-extrabold text-slate-950">4. Self-Hosting</h2>
            <p>When you deploy your own copy of AgentWall on Vercel + Supabase, you are the sole data controller and no telemetry is sent back to AgentWall&apos;s author.</p>
          </section>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
