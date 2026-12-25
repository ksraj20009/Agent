"use client";

import { useState } from "react";
import { ShieldAlert, Check, X, Clock, ArrowUpRight, ArrowDownLeft, Loader2 } from "lucide-react";
import type { PendingApproval } from "@/lib/types";

function formatRelative(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

export function ApprovalsQueue({
  approvals,
  onDecision,
}: {
  approvals: PendingApproval[];
  onDecision: (updated: PendingApproval) => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"PENDING" | "ALL">("PENDING");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const visible =
    filter === "PENDING"
      ? approvals.filter((a) => a.status === "PENDING")
      : approvals;

  const pendingCount = approvals.filter((a) => a.status === "PENDING").length;

  async function decide(id: string, status: "APPROVED" | "REJECTED") {
    setBusyId(id);
    setErrorMsg(null);
    try {
      const note = notes[id]?.trim();
      const res = await fetch(`/api/approvals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          ...(note ? { decision_note: note } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update approval.");
      onDecision(data.approval as PendingApproval);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not record decision.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            High-Risk Tool Approval Queue
            {pendingCount > 0 && (
              <span className="inline-flex items-center rounded-full bg-amber/15 border border-amber/35 px-2.5 py-0.5 text-xs font-mono font-semibold text-amber">
                {pendingCount} held
              </span>
            )}
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            Blocked calls matching rules like <code className="font-mono text-amber">delete_</code>,{" "}
            <code className="font-mono text-amber">refund_</code>,{" "}
            <code className="font-mono text-amber">transfer_</code>, or{" "}
            <code className="font-mono text-amber">drop_table</code> stay halted until you review them.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-subtle p-1 border border-line self-start">
          {(["PENDING", "ALL"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilter(mode)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                filter === mode
                  ? "bg-surface text-ink border border-line"
                  : "text-ink-muted hover:text-ink border border-transparent"
              }`}
            >
              {mode === "PENDING" ? `Pending (${pendingCount})` : `History (${approvals.length})`}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="rounded-xl border border-crimson/50 bg-crimson/12 p-3 text-sm text-crimson">
          {errorMsg}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center space-y-2">
          <ShieldAlert className="w-8 h-8 text-mint mx-auto opacity-80" aria-hidden="true" />
          <p className="text-sm font-semibold text-ink">
            {filter === "PENDING" ? "Zero held actions right now" : "No approval events yet"}
          </p>
          <p className="text-xs text-ink-muted max-w-md mx-auto">
            Try the “Simulate Unauthorized Refund Tool Call” button in the Test Firewall tab to watch KillLatch intercept and queue a live call here.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {visible.map((item) => {
            const isBusy = busyId === item.id;
            const preview = item.payload_preview ?? {};
            const toolCalls = Array.isArray(preview.tool_calls)
              ? (preview.tool_calls as string[])
              : [];
            const msgPreview =
              typeof preview.last_message_preview === "string"
                ? preview.last_message_preview
                : "";
            const reason = typeof preview.reason === "string" ? preview.reason : "";

            return (
              <article
                key={item.id}
                className={`rounded-2xl p-4 sm:p-5 space-y-3 border ${
                  item.status === "PENDING"
                    ? "bg-amber/[0.06] border-amber/45"
                    : item.status === "APPROVED"
                    ? "glass-card border-mint/30"
                    : "glass-card border-crimson/30"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider border ${
                          item.status === "PENDING"
                            ? "bg-amber/15 border-amber/35 text-amber"
                            : item.status === "APPROVED"
                            ? "bg-mint/12 border-mint/35 text-mint"
                            : "bg-crimson/12 border-crimson/40 text-crimson"
                        }`}
                      >
                        {item.status === "PENDING" ? "HELD_FOR_APPROVAL" : item.status}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-ink-muted">
                        {item.direction === "incoming" ? (
                          <ArrowDownLeft className="w-3.5 h-3.5 text-amber" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5 text-crimson" aria-hidden="true" />
                        )}
                        {item.direction}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-ink-subtle font-mono">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {formatRelative(item.created_at)}
                      </span>
                    </div>

                    <div className="flex items-baseline gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-base font-semibold text-ink">
                        {item.agent_name}
                      </h3>
                      <code className="text-xs font-mono text-amber">
                        rule: {item.matched_rule}
                      </code>
                      {item.tool_name && (
                        <code className="text-xs font-mono text-crimson">
                          tool: {item.tool_name}
                        </code>
                      )}
                    </div>

                    {reason && (
                      <p className="text-xs text-ink-muted">{reason}</p>
                    )}
                    {item.decision_note && (
                      <p className="text-xs text-mint font-mono">
                        Note: {item.decision_note}
                      </p>
                    )}
                  </div>

                  {item.status === "PENDING" && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => decide(item.id, "REJECTED")}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-crimson/40 bg-crimson/10 hover:bg-crimson/20 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-crimson transition cursor-pointer"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => decide(item.id, "APPROVED")}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-white transition cursor-pointer"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        Approve
                      </button>
                    </div>
                  )}
                </div>

                {item.status === "PENDING" && (
                  <input
                    type="text"
                    maxLength={500}
                    value={notes[item.id] ?? ""}
                    onChange={(e) =>
                      setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    placeholder="Optional audit note (e.g. Verified ticket #9921 with customer)"
                    aria-label="Optional decision note"
                    className="w-full rounded-xl border border-line bg-subtle px-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus:border-violet focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                )}

                {(toolCalls.length > 0 || msgPreview) && (
                  <pre className="rounded-xl border border-line terminal-box p-3 text-xs font-mono text-zinc-100 overflow-x-auto max-h-40">
                    <code>
                      {toolCalls.length > 0
                        ? `tool_calls:\n${toolCalls.map((t) => `  - ${t}`).join("\n")}${msgPreview ? `\n\nmessage: ${msgPreview}` : ""}`
                        : msgPreview}
                    </code>
                  </pre>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
