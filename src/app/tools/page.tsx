import type { Metadata } from "next";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { ToolsHub } from "@/components/tools-hub";

export const metadata: Metadata = {
  title: "Free AI Security Tools Hub — AgentWall",
  description: "100% free client-side AI security mini-tools: Loop Cost Calculator, System Prompt Hardener, PII & Secret Scrubber, MCP Schema Validator, Injection & Base64 Tester, Regex Tester, Pricing Comparator & Risk Quiz.",
};

export default function ToolsPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <SiteHeader active="/tools" />
      <main className="flex-1 mx-auto max-w-6xl w-full safe-x py-10 space-y-6">
        <div className="space-y-2 max-w-3xl">
          <span className="inline-flex rounded-full border border-brand/40 bg-brand/12 px-3 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-brand">
            100% Free · No Login Required · Runs In Browser
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-ink">
            Free AI Security Tools Hub
          </h1>
          <p className="text-sm sm:text-base text-ink-muted">
            Instant client-side calculators, scrubbers, validators, and red-team testers powered by AgentWall&apos;s real regex firewall engines.
          </p>
        </div>
        <ToolsHub />
      </main>
      <SiteFooter />
    </div>
  );
}
