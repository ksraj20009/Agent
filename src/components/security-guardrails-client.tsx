"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Trash2, Loader2, ShieldAlert, CheckCircle2, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Agent, CustomGuardRule } from "@/lib/types";

export function SecurityGuardrailsClient() {
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [rules, setRules] = useState<CustomGuardRule[]>([]);
  const [savingFlag, setSavingFlag] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Rule creator
  const [ruleName, setRuleName] = useState("");
  const [rulePattern, setRulePattern] = useState("");
  const [ruleAction, setRuleAction] = useState<"BLOCK" | "REDACT" | "HOLD">("BLOCK");
  const [ruleIsRegex, setRuleIsRegex] = useState(false);
  const [ruleBusy, setRuleBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (cancelled) return;
        if (!user) {
          setSignedIn(false);
          return;
        }
        setSignedIn(true);
        const [agRes, ruRes] = await Promise.all([
          fetch("/api/agents"),
          fetch("/api/rules"),
        ]);
        if (cancelled) return;
        if (agRes.ok) {
          const d = await agRes.json();
          const list = (d.agents ?? []) as Agent[];
          setAgents(list);
          if (list.length > 0) setSelectedAgentId((prev) => prev || list[0].id);
        }
        if (ruRes.ok) {
          const r = await ruRes.json();
          setRules((r.rules ?? []) as CustomGuardRule[]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeAgent = agents.find((a) => a.id === selectedAgentId);

  async function toggleAgentShield(field: keyof Agent, next: boolean) {
    if (!activeAgent) return;
    setSavingFlag(String(field));
    try {
      const res = await fetch(`/api/agents/${activeAgent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: next }),
      });
      if (res.ok) {
        setAgents((prev) => prev.map((a) => (a.id === activeAgent.id ? { ...a, [field]: next } : a)));
        setToast(`Saved ${String(field)} = ${next ? "ON" : "OFF"}`);
        setTimeout(() => setToast(null), 2000);
      }
    } finally {
      setSavingFlag(null);
    }
  }

  async function createRule(e: React.FormEvent) {
    e.preventDefault();
    setRuleBusy(true);
    try {
      const res = await fetch("/api/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agent_id: selectedAgentId || null,
          name: ruleName.trim(),
          pattern: rulePattern.trim(),
          action: ruleAction,
          is_regex: ruleIsRegex,
          enabled: true,
        }),
      });
      const data = await res.json();
      if (res.ok && data.rule) {
        setRules((prev) => [data.rule as CustomGuardRule, ...prev]);
        setRuleName("");
        setRulePattern("");
        setToast("Custom guard rule saved in Supabase.");
        setTimeout(() => setToast(null), 2200);
      }
    } finally {
      setRuleBusy(false);
    }
  }

  async function toggleRule(rule: CustomGuardRule) {
    const res = await fetch("/api/rules", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: rule.id, enabled: !rule.enabled }),
    });
    if (res.ok) {
      setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r)));
    }
  }

  async function deleteRule(id: string) {
    const res = await fetch(`/api/rules?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setRules((prev) => prev.filter((r) => r.id !== id));
  }

  if (loading) {
    return (
      <div className="glass-card rounded-3xl p-8 flex items-center justify-center gap-2 text-xs font-mono text-ink-muted">
        <Loader2 className="w-4 h-4 animate-spin text-brand" /> Loading live inline guardrails…
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="glass-card-orange rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-brand uppercase">
            <Lock className="w-3.5 h-3.5" /> Interactive Guardrails Console
          </div>
          <h2 className="text-lg font-black text-ink">Sign in to configure live per-agent shields &amp; regex rules</h2>
          <p className="text-xs text-ink-muted">Toggle PII redaction, secret leak blocker, deny-by-default tools, response cache, shadow mode, and custom regex rules.</p>
        </div>
        <Link href="/login" className="inline-flex items-center justify-center rounded-xl btn-orange px-5 py-2.5 text-xs font-bold whitespace-nowrap shrink-0">
          Sign In / Start Free
        </Link>
      </div>
    );
  }

  const shields: Array<{ key: keyof Agent; label: string; desc: string }> = [
    { key: "pii_redaction", label: "Zero-Latency PII Redactor", desc: "Scrubs emails, phones, cards, SSN, Aadhaar, PAN" },
    { key: "secret_blocker", label: "API Key & Secret Leak Blocker", desc: "Blocks sk-, ghp_, AIza, AWS, Stripe, Supabase keys" },
    { key: "prompt_injection_guard", label: "Prompt Injection Shield", desc: "14 jailbreak/SQLi/shell rules + Base64 decoder" },
    { key: "deny_by_default", label: "Deny-by-Default Tool Allow-List", desc: "Blocks every tool not listed in allow_tools" },
    { key: "response_cache_enabled", label: "Exact Response Cache", desc: "0ms / $0 token cost on identical deterministic prompts" },
    { key: "shadow_mode", label: "Shadow / Dry-Run Mode", desc: "Logs rule hits in headers without halting live traffic" },
    { key: "zero_log_mode", label: "Zero-Log Privacy Mode", desc: "Stores counts & costs only — never prompt text" },
  ];

  return (
    <section className="space-y-6">
      {toast && (
        <div className="rounded-xl border border-mint/45 bg-mint/12 px-4 py-2 text-xs font-mono text-mint flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      {/* Per-Agent Inline Shield Matrix */}
      <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-semibold text-ink">Inline Guardrails</h2>
              {activeAgent && (
                <span className="rounded-full border border-line bg-subtle px-2.5 py-0.5 text-[11px] font-mono text-ink-muted tabular">
                  {
                    shields.filter((s) =>
                      s.key === "secret_blocker" || s.key === "prompt_injection_guard"
                        ? activeAgent[s.key] !== false
                        : Boolean(activeAgent[s.key])
                    ).length
                  }{" "}
                  of {shields.length} active
                </span>
              )}
            </div>
            <p className="text-xs text-ink-muted mt-0.5">Every toggle updates Postgres immediately and takes effect on the next proxy request.</p>
          </div>
          {agents.length > 0 && (
            <select
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              className="rounded-xl border border-line bg-subtle px-3 py-2 text-xs font-semibold text-ink"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>{a.name} ({a.provider})</option>
              ))}
            </select>
          )}
        </div>

        {!activeAgent ? (
          <div className="text-xs text-ink-muted">
            No agents created yet. <Link href="/agents" className="text-brand font-bold underline">Create your first agent in Agent Studio →</Link>
          </div>
        ) : (
          <div className="rounded-xl border border-line divide-y divide-line overflow-hidden">
            {shields.map((s) => {
              const checked = s.key === "secret_blocker" || s.key === "prompt_injection_guard"
                ? activeAgent[s.key] !== false
                : Boolean(activeAgent[s.key]);
              return (
                <label
                  key={String(s.key)}
                  className="flex items-center justify-between gap-4 px-4 py-3 cursor-pointer hover:bg-subtle/40 transition"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-ink">{s.label}</div>
                    <div className="text-xs text-ink-muted">{s.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    disabled={savingFlag === String(s.key)}
                    checked={checked}
                    onChange={(e) => toggleAgentShield(s.key, e.target.checked)}
                    className="ag-switch ag-switch-mint"
                  />
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Custom Regex / Keyword Rule Builder */}
      <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-brand" />
          <h2 className="text-lg font-black text-ink">Custom Regex &amp; Keyword Rule Builder</h2>
        </div>

        <form onSubmit={createRule} className="grid sm:grid-cols-12 gap-2.5">
          <input
            required
            type="text"
            value={ruleName}
            onChange={(e) => setRuleName(e.target.value)}
            placeholder="Rule name (e.g. Competitor Block)"
            className="sm:col-span-3 rounded-xl border border-line bg-subtle px-3 py-2 text-xs text-ink"
          />
          <input
            required
            type="text"
            value={rulePattern}
            onChange={(e) => setRulePattern(e.target.value)}
            placeholder="Keyword or regex (e.g. refund|wire)"
            className="sm:col-span-4 rounded-xl border border-line bg-subtle px-3 py-2 text-xs font-mono text-ink"
          />
          <select
            value={ruleAction}
            onChange={(e) => setRuleAction(e.target.value as "BLOCK" | "REDACT" | "HOLD")}
            className="sm:col-span-2 rounded-xl border border-line bg-subtle px-3 py-2 text-xs text-ink"
          >
            <option value="BLOCK">BLOCK (403)</option>
            <option value="HOLD">HOLD (Queue)</option>
            <option value="REDACT">REDACT</option>
          </select>
          <label className="sm:col-span-1 flex items-center justify-center gap-1 rounded-xl border border-line bg-subtle px-2 py-2 text-[11px] font-mono text-ink-muted cursor-pointer">
            <input type="checkbox" checked={ruleIsRegex} onChange={(e) => setRuleIsRegex(e.target.checked)} />
            Rx
          </label>
          <button type="submit" disabled={ruleBusy} className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl btn-orange px-3 py-2 text-xs font-bold cursor-pointer">
            {ruleBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Add Rule
          </button>
        </form>

        <div className="divide-y divide-line">
          {rules.length === 0 ? (
            <p className="py-4 text-xs text-ink-muted text-center">No custom rules saved yet. Add a keyword or regex pattern above, or use &ldquo;1-Click Turn Into Rule&rdquo; in the Ledger.</p>
          ) : (
            rules.map((r) => (
              <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 flex-wrap min-w-0">
                  <span className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold border ${r.action === "BLOCK" ? "bg-crimson/15 border-crimson/40 text-crimson" : r.action === "HOLD" ? "bg-amber/15 border-amber/40 text-amber" : "bg-mint/15 border-mint/40 text-mint"}`}>
                    {r.action}
                  </span>
                  <span className="font-bold text-ink">{r.name}</span>
                  <code className="text-brand font-mono bg-subtle border border-line rounded px-1.5 py-0.5">{r.pattern}</code>
                  {r.is_regex && <span className="text-[10px] font-mono text-ink-subtle">REGEX</span>}
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={r.enabled} onChange={() => toggleRule(r)} className="ag-switch ag-switch-mint" />
                  <button type="button" onClick={() => deleteRule(r.id)} aria-label={`Delete rule ${r.name}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-crimson/35 bg-crimson/12 text-crimson cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
