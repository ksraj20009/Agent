"use client";

import { useState } from "react";
import {
  Bell,
  Plus,
  Send,
  Trash2,
  Loader2,
  ShieldCheck,
  History,
  BookMarked,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  ALERT_EVENT_OPTIONS,
  type AgentWithSpend,
  type AlertWebhook,
  type AuditEvent,
  type PolicyTemplate,
  type WebhookFormat,
} from "@/lib/types";
import { BUILTIN_POLICY_BLUEPRINTS, type PolicyBlueprint } from "@/lib/security-shields";

export function PoliciesAlertsPanel({
  agents,
  webhooks,
  policies,
  auditEvents,
  onWebhooksChange,
  onPoliciesChange,
  onApplyPolicyToAgent,
  onNotify,
}: {
  agents: AgentWithSpend[];
  webhooks: AlertWebhook[];
  policies: PolicyTemplate[];
  auditEvents: AuditEvent[];
  onWebhooksChange: (next: AlertWebhook[]) => void;
  onPoliciesChange: (next: PolicyTemplate[]) => void;
  onApplyPolicyToAgent: (agentId: string, bp: PolicyBlueprint | PolicyTemplate) => Promise<void>;
  onNotify: (kind: "mint" | "crimson", msg: string) => void;
}) {
  const [subTab, setSubTab] = useState<"webhooks" | "policies" | "audit">("webhooks");

  // Webhook form state
  const [whName, setWhName] = useState("");
  const [whUrl, setWhUrl] = useState("");
  const [whFormat, setWhFormat] = useState<WebhookFormat>("slack");
  const [whEvents, setWhEvents] = useState<string[]>(ALERT_EVENT_OPTIONS.map((e) => e.id));
  const [whBusy, setWhBusy] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);

  // Apply policy selector
  const [applyTarget, setApplyTarget] = useState<string>(agents[0]?.id ?? "");
  const [applyingId, setApplyingId] = useState<string | null>(null);

  // Custom policy creator
  const [polName, setPolName] = useState("");
  const [polDesc, setPolDesc] = useState("");
  const [polRpm, setPolRpm] = useState("25");
  const [polHourly, setPolHourly] = useState("1.50");
  const [polDaily, setPolDaily] = useState("5.00");
  const [polBusy, setPolBusy] = useState(false);

  async function createWebhook(e: React.FormEvent) {
    e.preventDefault();
    setWhBusy(true);
    try {
      const res = await fetch("/api/webhooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: whName.trim(),
          url: whUrl.trim(),
          format: whFormat,
          events: whEvents,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create webhook.");
      onWebhooksChange([data.webhook as AlertWebhook, ...webhooks]);
      setWhName("");
      setWhUrl("");
      onNotify("mint", "Alert webhook saved in Supabase.");
    } catch (err) {
      onNotify("crimson", err instanceof Error ? err.message : "Could not save webhook.");
    } finally {
      setWhBusy(false);
    }
  }

  async function testWebhook(id: string) {
    setTestingId(id);
    try {
      const res = await fetch(`/api/webhooks/${id}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Webhook test failed.");
      onWebhooksChange(
        webhooks.map((w) =>
          w.id === id
            ? { ...w, last_triggered_at: new Date().toISOString(), last_status: data.status }
            : w
        )
      );
      if (data.ok) {
        onNotify("mint", `Test alert delivered (HTTP ${data.status}).`);
      } else {
        onNotify("crimson", `Test alert returned HTTP ${data.status || "unreachable"}.`);
      }
    } catch (err) {
      onNotify("crimson", err instanceof Error ? err.message : "Test delivery failed.");
    } finally {
      setTestingId(null);
    }
  }

  async function deleteWebhook(id: string) {
    const res = await fetch(`/api/webhooks/${id}`, { method: "DELETE" });
    if (res.ok) {
      onWebhooksChange(webhooks.filter((w) => w.id !== id));
      onNotify("crimson", "Webhook deleted.");
    }
  }

  async function createCustomPolicy(e: React.FormEvent) {
    e.preventDefault();
    setPolBusy(true);
    try {
      const res = await fetch("/api/policies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: polName.trim(),
          description: polDesc.trim(),
          max_rpm: Number(polRpm),
          hourly_budget_usd: Number(polHourly),
          daily_budget_usd: Number(polDaily),
          blocked_tools: ["delete_", "refund_", "transfer_", "drop_table"],
          prompt_injection_guard: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save blueprint.");
      onPoliciesChange([data.policy as PolicyTemplate, ...policies]);
      setPolName("");
      setPolDesc("");
      onNotify("mint", "Policy blueprint saved.");
    } catch (err) {
      onNotify("crimson", err instanceof Error ? err.message : "Failed to save blueprint.");
    } finally {
      setPolBusy(false);
    }
  }

  async function deletePolicy(id: string) {
    const res = await fetch(`/api/policies/${id}`, { method: "DELETE" });
    if (res.ok) {
      onPoliciesChange(policies.filter((p) => p.id !== id));
      onNotify("crimson", "Blueprint deleted.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-xl bg-[#FFF8F2] p-1 border border-orange-100">
        {(
          [
            { id: "webhooks", label: `Alert Webhooks (${webhooks.length})`, icon: Bell },
            { id: "policies", label: "Policy Blueprints", icon: BookMarked },
            { id: "audit", label: `Audit Trail (${auditEvents.length})`, icon: History },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSubTab(item.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              subTab === item.id ? "btn-orange" : "text-slate-600 hover:text-[#C2410C]"
            }`}
          >
            <item.icon className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden xs:inline sm:inline">{item.label}</span>
          </button>
        ))}
      </div>

      {/* Subtab 1: Webhooks */}
      {subTab === "webhooks" && (
        <div className="space-y-4">
          <form onSubmit={createWebhook} className="glass-card rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Real-Time Alert Webhooks</h2>
              <p className="text-xs text-slate-600">
                Get instant Slack, Discord, or HMAC-SHA256 signed HTTPS notifications whenever a Kill Switch trips, a loop is halted, or a tool call is held.
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={whName}
                onChange={(e) => setWhName(e.target.value)}
                placeholder="Label (e.g. Founder Slack)"
                aria-label="Webhook name"
                className="rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-xs text-slate-900"
              />
              <input
                type="url"
                required
                value={whUrl}
                onChange={(e) => setWhUrl(e.target.value)}
                placeholder="https://hooks.slack.com/services/..."
                aria-label="Webhook HTTPS URL"
                className="rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-xs font-mono text-slate-900"
              />
              <select
                value={whFormat}
                onChange={(e) => setWhFormat(e.target.value as WebhookFormat)}
                aria-label="Webhook payload format"
                className="rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-xs text-slate-900"
              >
                <option value="slack">Slack Webhook</option>
                <option value="discord">Discord Webhook</option>
                <option value="generic">Generic HMAC-SHA256 JSON</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ALERT_EVENT_OPTIONS.map((evt) => {
                const active = whEvents.includes(evt.id);
                return (
                  <button
                    key={evt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setWhEvents((prev) =>
                        active
                          ? prev.length > 1
                            ? prev.filter((x) => x !== evt.id)
                            : prev
                          : [...prev, evt.id]
                      )
                    }
                    className={`rounded-lg border px-2 py-1 text-[10px] font-mono transition cursor-pointer ${
                      active
                        ? "border-emerald-300 bg-emerald-50 text-mint"
                        : "border-orange-100 bg-[#FFF8F2] text-slate-500"
                    }`}
                  >
                    {evt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={whBusy}
              className="inline-flex items-center gap-2 rounded-xl bg-violet hover:bg-violet-hover px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              {whBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              Add Webhook
            </button>
          </form>

          {webhooks.length === 0 ? (
            <div className="glass-card rounded-2xl p-6 text-center text-xs text-slate-600">
              No outbound webhooks configured yet. Add a Slack, Discord, or custom HTTPS URL above.
            </div>
          ) : (
            <div className="grid gap-3">
              {webhooks.map((w) => (
                <div
                  key={w.id}
                  className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-slate-900">{w.name}</span>
                      <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-mono uppercase text-slate-600">
                        {w.format}
                      </span>
                      {w.last_status !== null && (
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-mono ${
                            w.last_status >= 200 && w.last_status < 300 ? "text-mint" : "text-crimson"
                          }`}
                        >
                          {w.last_status >= 200 && w.last_status < 300 ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <AlertCircle className="w-3 h-3" />
                          )}
                          HTTP {w.last_status || "ERR"}
                        </span>
                      )}
                    </div>
                    <code className="block text-[11px] font-mono text-slate-500 truncate">
                      {w.url}
                    </code>
                    <div className="text-[10px] font-mono text-slate-500">
                      Events: {w.events.length} subscribed · HMAC secret stored server-side
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={testingId === w.id}
                      onClick={() => testWebhook(w.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3 py-2 text-xs font-semibold text-mint cursor-pointer"
                    >
                      {testingId === w.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      Test Alert
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteWebhook(w.id)}
                      aria-label={`Delete ${w.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-crimson cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Subtab 2: Policy Blueprints */}
      {subTab === "policies" && (
        <div className="space-y-4">
          {agents.length > 0 && (
            <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <span className="text-xs font-semibold text-slate-900 shrink-0">
                1-Tap Apply Target Agent:
              </span>
              <select
                value={applyTarget || agents[0]?.id}
                onChange={(e) => setApplyTarget(e.target.value)}
                aria-label="Target agent for blueprint"
                className="flex-1 rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-xs text-slate-900"
              >
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.max_rpm} RPM · ${a.daily_budget_usd}/day)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            {[...BUILTIN_POLICY_BLUEPRINTS, ...policies].map((bp) => {
              const isCustom = !bp.id.startsWith("builtin-");
              return (
                <article key={bp.id} className="glass-card rounded-2xl p-4 space-y-2.5 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase text-mint mb-1">
                        <ShieldCheck className="w-3 h-3" />
                        {isCustom ? "Custom Blueprint" : "Built-In Blueprint"}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">{bp.name}</h3>
                    </div>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => deletePolicy(bp.id)}
                        aria-label={`Delete ${bp.name}`}
                        className="text-crimson p-1 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 flex-1">{bp.description}</p>
                  <div className="text-[11px] font-mono text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
                    <span>{bp.max_rpm} RPM</span>
                    <span>${bp.hourly_budget_usd}/hr</span>
                    <span>${bp.daily_budget_usd}/day</span>
                    {bp.pii_redaction && <span className="text-mint">PII ON</span>}
                    {bp.prompt_injection_guard && <span className="text-[#C2410C]">INJ ON</span>}
                  </div>
                  {agents.length > 0 && (
                    <button
                      type="button"
                      disabled={applyingId === bp.id}
                      onClick={async () => {
                        const targetId = applyTarget || agents[0].id;
                        setApplyingId(bp.id);
                        try {
                          await onApplyPolicyToAgent(targetId, bp);
                        } finally {
                          setApplyingId(null);
                        }
                      }}
                      className="rounded-xl bg-violet hover:bg-violet-hover px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      {applyingId === bp.id ? "Applying..." : "Apply to Selected Agent"}
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          <form onSubmit={createCustomPolicy} className="glass-card rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Save Custom Policy Blueprint</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={polName}
                onChange={(e) => setPolName(e.target.value)}
                placeholder="Blueprint name"
                className="rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-xs text-slate-900"
              />
              <input
                type="text"
                value={polDesc}
                onChange={(e) => setPolDesc(e.target.value)}
                placeholder="Short description"
                className="rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <input
                type="number"
                required
                min={1}
                value={polRpm}
                onChange={(e) => setPolRpm(e.target.value)}
                placeholder="RPM"
                aria-label="Blueprint RPM"
                className="rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-xs font-mono text-slate-900"
              />
              <input
                type="number"
                required
                min={0}
                step="0.01"
                value={polHourly}
                onChange={(e) => setPolHourly(e.target.value)}
                placeholder="$/hr"
                aria-label="Blueprint hourly USD"
                className="rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-xs font-mono text-slate-900"
              />
              <input
                type="number"
                required
                min={0}
                step="0.01"
                value={polDaily}
                onChange={(e) => setPolDaily(e.target.value)}
                placeholder="$/day"
                aria-label="Blueprint daily USD"
                className="rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-xs font-mono text-slate-900"
              />
            </div>
            <button
              type="submit"
              disabled={polBusy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-mint text-white px-4 py-2 text-xs font-bold cursor-pointer"
            >
              {polBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              Save Blueprint
            </button>
          </form>
        </div>
      )}

      {/* Subtab 3: Audit Trail */}
      {subTab === "audit" && (
        <div className="glass-card rounded-2xl overflow-hidden">
          {auditEvents.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-600">
              No control-plane audit events yet. Agent edits, kill-switch flips, key rotations, and approvals log here automatically.
            </div>
          ) : (
            <div className="divide-y divide-orange-100">
              {auditEvents.map((evt) => (
                <div key={evt.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <span className="rounded-md bg-[#FFF2E8] border border-[#FFBA8C] px-2 py-0.5 font-mono text-[10px] font-bold text-[#C2410C]">
                      {evt.action}
                    </span>
                    <span className="text-slate-900 font-semibold truncate">
                      {evt.target_name ?? evt.target_type}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 shrink-0">
                    {new Date(evt.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
