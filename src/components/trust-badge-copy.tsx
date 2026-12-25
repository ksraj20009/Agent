"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

export function TrustBadgeCopy({ agentKey, origin }: { agentKey: string; origin: string }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const badgeUrl = `${origin}/api/badge/${agentKey}`;
  const trustUrl = `${origin}/trust/${agentKey}`;
  const mdSnippet = `[![Protected by KillLatch](${badgeUrl})](${trustUrl})`;
  const htmlSnippet = `<a href="${trustUrl}" target="_blank" rel="noopener"><img src="${badgeUrl}" alt="Protected by KillLatch" /></a>`;

  async function copy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(id);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-3">
      {[
        { id: "md", label: "GitHub README Markdown Badge", code: mdSnippet },
        { id: "html", label: "Website Footer HTML Widget", code: htmlSnippet },
        { id: "url", label: "Public Trust Page URL", code: trustUrl },
      ].map((item) => (
        <div key={item.id} className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-ink">
            <span>{item.label}</span>
            <button
              type="button"
              onClick={() => copy(item.id, item.code)}
              className="inline-flex items-center gap-1 rounded-lg border border-brand/40 bg-brand/12 px-2.5 py-1 text-[11px] font-mono text-brand cursor-pointer"
            >
              {copiedKey === item.id ? <Check className="w-3 h-3 text-mint" /> : <Copy className="w-3 h-3" />}
              {copiedKey === item.id ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="terminal-box rounded-xl p-3 text-[11px] font-mono text-emerald-300 overflow-x-auto">
            <code>{item.code}</code>
          </pre>
        </div>
      ))}
    </div>
  );
}
