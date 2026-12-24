import { Activity, ShieldAlert, DollarSign, Cpu } from "lucide-react";
import { formatUsd } from "@/lib/pricing";

export function KpiGrid({
  totalRequests,
  blockedCount,
  totalSpendUsd,
  activeAgents,
  totalAgents,
  masterKillActive,
}: {
  totalRequests: number;
  blockedCount: number;
  totalSpendUsd: number;
  activeAgents: number;
  totalAgents: number;
  masterKillActive: boolean;
}) {
  const cards = [
    {
      label: "Total Requests",
      value: totalRequests.toLocaleString(),
      hint: "Logged in Postgres ledger",
      icon: Activity,
      accent: "text-[#c4b5fd]",
      iconBg: "bg-violet/15 border-violet/35",
    },
    {
      label: "Attacks / Loops Blocked",
      value: blockedCount.toLocaleString(),
      hint: "403 / 429 / Held calls",
      icon: ShieldAlert,
      accent: blockedCount > 0 ? "text-crimson" : "text-ink-muted",
      iconBg:
        blockedCount > 0
          ? "bg-crimson/15 border-crimson/40"
          : "bg-white/5 border-white/10",
    },
    {
      label: "Total Spend Tracked",
      value: formatUsd(totalSpendUsd),
      hint: "Across all BYOK agents",
      icon: DollarSign,
      accent: "text-mint",
      iconBg: "bg-mint/10 border-mint/30",
    },
    {
      label: "Active Agents",
      value: masterKillActive ? `0 / ${totalAgents}` : `${activeAgents} / ${totalAgents}`,
      hint: masterKillActive ? "Master kill switch ON" : "Accepting guarded traffic",
      icon: Cpu,
      accent: masterKillActive ? "text-crimson" : "text-mint",
      iconBg: masterKillActive
        ? "bg-crimson/15 border-crimson/40"
        : "bg-mint/10 border-mint/30",
    },
  ];

  return (
    <section
      aria-label="Key telemetry metrics"
      className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
    >
      {cards.map((card) => (
        <div
          key={card.label}
          className={`rounded-2xl p-4 sm:p-5 transition ${
            masterKillActive && card.label === "Active Agents"
              ? "glass-card-crimson"
              : "glass-card"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-ink-muted leading-snug">
              {card.label}
            </span>
            <div
              className={`h-8 w-8 sm:h-9 sm:w-9 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBg}`}
            >
              <card.icon className={`w-4 h-4 ${card.accent}`} aria-hidden="true" />
            </div>
          </div>
          <div className={`mt-3 text-2xl sm:text-3xl font-extrabold font-mono tabular tracking-tight ${card.accent}`}>
            {card.value}
          </div>
          <div className="mt-1 text-[11px] text-ink-subtle leading-tight">
            {card.hint}
          </div>
        </div>
      ))}
    </section>
  );
}
