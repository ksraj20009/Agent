import { formatUsd } from "@/lib/pricing";

export function KpiGrid({
  totalRequests,
  blockedCount,
  totalSpendUsd,
  totalSavedUsd = 0,
  activeAgents,
  totalAgents,
  masterKillActive,
}: {
  totalRequests: number;
  blockedCount: number;
  totalSpendUsd: number;
  totalSavedUsd?: number;
  activeAgents: number;
  totalAgents: number;
  masterKillActive: boolean;
}) {
  const estInr = Math.round(totalSpendUsd * 84);
  const savedInr = Math.round(totalSavedUsd * 84);

  const metrics = [
    {
      label: "Requests",
      value: totalRequests.toLocaleString(),
      hint: "Protected in ledger",
      valueClass: "text-ink",
    },
    {
      label: "Blocked / Held",
      value: blockedCount.toLocaleString(),
      hint: "403 · 429 · Queue",
      valueClass: blockedCount > 0 ? "text-crimson" : "text-ink",
    },
    {
      label: "Saved",
      value: formatUsd(totalSavedUsd, totalSavedUsd < 1 ? 3 : 2),
      hint: `≈ ₹${savedInr.toLocaleString()} · cache & blocks`,
      valueClass: "text-mint",
    },
    {
      label: "Spend tracked",
      value: formatUsd(totalSpendUsd),
      hint: `≈ ₹${estInr.toLocaleString()} BYOK`,
      valueClass: "text-ink",
    },
    {
      label: "Active agents",
      value: masterKillActive ? `0 / ${totalAgents}` : `${activeAgents} / ${totalAgents}`,
      hint: masterKillActive ? "Master kill active" : "Guarding traffic",
      valueClass: masterKillActive ? "text-crimson" : "text-ink",
    },
  ];

  return (
    <section
      aria-label="Key telemetry metrics"
      className="rounded-2xl border border-line bg-surface overflow-hidden grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y lg:divide-y-0 lg:divide-x divide-line"
    >
      {metrics.map((m) => (
        <div
          key={m.label}
          className={`px-4 sm:px-5 py-4 min-w-0 ${
            masterKillActive && m.label === "Active agents" ? "bg-crimson/8" : ""
          }`}
        >
          <div className="text-[11px] font-medium text-ink-subtle truncate">{m.label}</div>
          <div className={`mt-1.5 text-xl sm:text-2xl font-semibold font-mono tabular tracking-tight ${m.valueClass}`}>
            {m.value}
          </div>
          <div className="mt-1 text-[11px] text-ink-subtle truncate">{m.hint}</div>
        </div>
      ))}
    </section>
  );
}
