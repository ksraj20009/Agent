import { Activity, ShieldAlert, DollarSign, Cpu, PiggyBank } from "lucide-react";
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
  const cards = [
    {
      label: "Requests Protected",
      value: totalRequests.toLocaleString(),
      hint: "Live Postgres ledger",
      icon: Activity,
      accent: "text-brand",
      iconBg: "bg-brand/12 border-brand/40",
    },
    {
      label: "Threats Blocked",
      value: blockedCount.toLocaleString(),
      hint: "403 / 429 / Held calls",
      icon: ShieldAlert,
      accent: blockedCount > 0 ? "text-crimson" : "text-ink-muted",
      iconBg:
        blockedCount > 0
          ? "bg-crimson/12 border-crimson/35"
          : "bg-subtle border-line",
    },
    {
      label: "Dollars Saved",
      value: formatUsd(totalSavedUsd, totalSavedUsd < 1 ? 3 : 2),
      hint: `≈ ₹${savedInr.toLocaleString()} blocks + cache`,
      icon: PiggyBank,
      accent: "text-mint",
      iconBg: "bg-mint/12 border-mint/30",
    },
    {
      label: "Spend Tracked",
      value: formatUsd(totalSpendUsd),
      hint: `≈ ₹${estInr.toLocaleString()} BYOK pass-through`,
      icon: DollarSign,
      accent: "text-ink",
      iconBg: "bg-subtle border-line",
    },
    {
      label: "Active Agents",
      value: masterKillActive ? `0 / ${totalAgents}` : `${activeAgents} / ${totalAgents}`,
      hint: masterKillActive ? "Master kill switch ON" : "Guarding live traffic",
      icon: Cpu,
      accent: masterKillActive ? "text-crimson" : "text-mint",
      iconBg: masterKillActive
        ? "bg-crimson/12 border-crimson/35"
        : "bg-mint/12 border-mint/30",
    },
  ];

  return (
    <section
      aria-label="Key telemetry metrics"
      className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4"
    >
      {cards.map((card) => (
        <div
          key={card.label}
          className={`rounded-2xl p-4 transition ${
            masterKillActive && card.label === "Active Agents"
              ? "glass-card-crimson"
              : "glass-card hover:border-brand/45"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-ink-subtle leading-snug">
              {card.label}
            </span>
            <div
              className={`h-8 w-8 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBg}`}
            >
              <card.icon className={`w-4 h-4 ${card.accent}`} aria-hidden="true" />
            </div>
          </div>
          <div className={`mt-2.5 text-xl sm:text-2xl font-black font-mono tabular tracking-tight ${card.accent}`}>
            {card.value}
          </div>
          <div className="mt-1 text-[11px] text-ink-subtle leading-tight font-medium">
            {card.hint}
          </div>
        </div>
      ))}
    </section>
  );
}
