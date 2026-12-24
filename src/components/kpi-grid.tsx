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
  const estInr = Math.round(totalSpendUsd * 84);
  const cards = [
    {
      label: "Total Requests",
      value: totalRequests.toLocaleString(),
      hint: "Logged in Postgres ledger",
      icon: Activity,
      accent: "text-[#FF5500]",
      iconBg: "bg-[#FFF2E8] border-[#FFBA8C]",
    },
    {
      label: "Attacks / Loops Blocked",
      value: blockedCount.toLocaleString(),
      hint: "403 / 429 / Held calls",
      icon: ShieldAlert,
      accent: blockedCount > 0 ? "text-red-600" : "text-slate-700",
      iconBg:
        blockedCount > 0
          ? "bg-red-50 border-red-200"
          : "bg-slate-50 border-slate-200",
    },
    {
      label: "Spend Tracked",
      value: formatUsd(totalSpendUsd),
      hint: `≈ ₹${estInr.toLocaleString()} BYOK pass-through`,
      icon: DollarSign,
      accent: "text-emerald-700",
      iconBg: "bg-emerald-50 border-emerald-200",
    },
    {
      label: "Active Agents",
      value: masterKillActive ? `0 / ${totalAgents}` : `${activeAgents} / ${totalAgents}`,
      hint: masterKillActive ? "Master kill switch ON" : "Accepting guarded traffic",
      icon: Cpu,
      accent: masterKillActive ? "text-red-600" : "text-emerald-700",
      iconBg: masterKillActive
        ? "bg-red-50 border-red-200"
        : "bg-emerald-50 border-emerald-200",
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
              : "glass-card hover:border-[#FFBA8C]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 leading-snug">
              {card.label}
            </span>
            <div
              className={`h-8 w-8 sm:h-9 sm:w-9 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBg}`}
            >
              <card.icon className={`w-4 h-4 ${card.accent}`} aria-hidden="true" />
            </div>
          </div>
          <div className={`mt-3 text-2xl sm:text-3xl font-black font-mono tabular tracking-tight ${card.accent}`}>
            {card.value}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 leading-tight font-medium">
            {card.hint}
          </div>
        </div>
      ))}
    </section>
  );
}
