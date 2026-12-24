import { SiteHeader, SiteFooter } from "@/components/site-chrome";

export const metadata = {
  title: "Terms of Service & Acceptable Use — AgentWall",
  description: "Human-in-control usage terms, zero scraping policy, BYOK responsibilities, and limitation of liability.",
};

export default function TermsPage() {
  return (
    <div className="min-h-dvh flex flex-col cyber-grid">
      <SiteHeader />
      <main className="flex-1 mx-auto w-full max-w-4xl safe-x py-10 space-y-6 safe-bottom">
        <div className="space-y-2">
          <div className="text-[11px] font-mono font-bold uppercase text-[#C2410C]">Effective Date: December 24, 2026</div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-950">Terms of Service &amp; Acceptable Use</h1>
          <p className="text-sm text-slate-600">Clear rules that keep users, third-party AI accounts, and the platform safe.</p>
        </div>

        <article className="glass-card rounded-3xl p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-extrabold text-slate-950">1. Human-in-Control &amp; Provider Compliance</h2>
            <p>AgentWall is strictly a drafting, security-scanning, and BYOK firewall tool. You agree <strong>not</strong> to modify or use AgentWall to auto-submit messages, scrape third-party AI websites, bypass CAPTCHAs, resell shared subscriptions, or violate OpenAI, Anthropic, Google, or Perplexity Terms of Service.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-extrabold text-slate-950">2. BYOK Responsibility</h2>
            <p>You supply and remain solely responsible for your own upstream LLM provider API keys, usage charges, and compliance with provider policies. Estimated USD/INR spend calculations inside AgentWall are best-effort runtime controls and may differ slightly from official provider invoices.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-extrabold text-slate-950">3. No Legal or Financial Guarantee</h2>
            <p>CodeWall static reviews and EnvGuard scans catch common risks using deterministic rules, but do not replace professional security audits or legal review. Always verify critical code and production permissions before deployment.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-extrabold text-slate-950">4. Service Provided &ldquo;As Is&rdquo;</h2>
            <p>AgentWall is provided free of charge &ldquo;as is&rdquo; without warranties of any kind. To the fullest extent permitted by law, AgentWall and its creators are not liable for indirect damages, upstream provider outages, billing discrepancies, or third-party account actions.</p>
          </section>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
