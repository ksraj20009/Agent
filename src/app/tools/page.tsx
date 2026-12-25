import type { Metadata } from "next";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { ToolsHub } from "@/components/tools-hub";

export const metadata: Metadata = {
  title: "Free AI Security Tools Hub — KillLatch",
  description: "Free client-side AI security mini-tools: Loop Cost Calculator, System Prompt Hardener, PII & Secret Scrubber, MCP Schema Validator, Injection & Base64 Tester, Regex Tester, Pricing Comparator & Risk Quiz.",
};

export default function ToolsPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <SiteHeader active="/tools" />
      <main className="flex-1 mx-auto max-w-6xl w-full safe-x py-10 sm:py-12 space-y-8">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono font-medium uppercase tracking-wider text-brand">
            Free · No login · Runs locally
          </p>
          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-ink">
            Security tools
          </h1>
          <p className="text-sm sm:text-[15px] text-ink-muted leading-relaxed">
            Client-side calculators, scrubbers, validators, and testers powered by KillLatch&apos;s firewall rules.
          </p>
        </div>
        <ToolsHub />
      </main>
      <SiteFooter />
    </div>
  );
}
