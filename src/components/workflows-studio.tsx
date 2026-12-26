"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  KeyRound,
  Layers,
  Loader2,
  Play,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Workflow,
  Zap,
} from "lucide-react";
import {
  WORKFLOW_TEMPLATES,
  type WorkflowExecutionKind,
  type WorkflowMode,
  type WorkflowRecord,
  type WorkflowTaskRecord,
} from "@/lib/workflows";
import type { Agent } from "@/lib/types";

type StudioTab = "runner" | "tasks" | "templates";

interface DraftStep {
  localId: string;
  agent_id: string;
  role_label: string;
  prompt: string;
}

const STATUS_BADGE: Record<string, string> = {
  completed: "border-mint/35 bg-mint/12 text-mint",
  allowed: "border-mint/35 bg-mint/12 text-mint",
  ALLOWED: "border-mint/35 bg-mint/12 text-mint",
  REDACTED: "border-brand/40 bg-brand/12 text-brand",
  blocked: "border-crimson/40 bg-crimson/15 text-crimson",
  BLOCKED: "border-crimson/40 bg-crimson/15 text-crimson",
  held: "border-amber-500/40 bg-amber-500/12 text-amber-400",
  HELD: "border-amber-500/40 bg-amber-500/12 text-amber-400",
  failed: "border-crimson/40 bg-crimson/12 text-crimson",
  partial: "border-amber-500/40 bg-amber-500/12 text-amber-400",
  running: "border-brand/40 bg-brand/15 text-brand",
  queued: "border-line bg-subtle text-ink-muted",
  draft: "border-line bg-subtle text-ink-muted",
  PENDING: "border-line bg-subtle text-ink-muted",
};

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function WorkflowsStudio({
  initialWorkflows,
  initialTasks,
  agents,
  masterKillActive,
}: {
  initialWorkflows: WorkflowRecord[];
  initialTasks: WorkflowTaskRecord[];
  agents: Pick<Agent, "id" | "name" | "provider" | "default_model" | "kill_switch">[];
  masterKillActive: boolean;
}) {
  const [tab, setTab] = useState<StudioTab>("runner");
  const [workflows, setWorkflows] = useState<WorkflowRecord[]>(initialWorkflows);
  const [tasks, setTasks] = useState<WorkflowTaskRecord[]>(initialTasks);

  // Builder / Dual-Agent Runner state
  const [name, setName] = useState("Dual-Agent Build & Audit");
  const [description, setDescription] = useState(
    "Agent A executes the primary task while Agent B independently reviews it under KillLatch guardrails."
  );
  const [mode, setMode] = useState<WorkflowMode>("sequential");
  const [executionKind, setExecutionKind] = useState<WorkflowExecutionKind>("context_pilot");
  const [ephemeralApiKey, setEphemeralApiKey] = useState("");
  const [steps, setSteps] = useState<DraftStep[]>([
    {
      localId: "step-a",
      agent_id: agents[0]?.id ?? "",
      role_label: "Agent A · Builder",
      prompt:
        "Outline a secure, zero-downtime deployment checklist for a Next.js + Postgres app with rollback steps.",
    },
    {
      localId: "step-b",
      agent_id: agents[1]?.id ?? agents[0]?.id ?? "",
      role_label: "Agent B · Security Reviewer",
      prompt:
        "Review the previous agent's plan for leaked secrets, missing RLS checks, auth bypasses, or runaway cost risks.",
    },
  ]);

  const [running, setRunning] = useState(false);
  const [runningWfId, setRunningWfId] = useState<string | null>(null);
  const [activeWorkflow, setActiveWorkflow] = useState<WorkflowRecord | null>(
    initialWorkflows[0] ?? null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // All Tasks Monitor filters
  const [taskSearch, setTaskSearch] = useState("");
  const [taskFilter, setTaskFilter] = useState<string>("all");
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  async function refreshAll() {
    const res = await fetch("/api/workflows", { cache: "no-store" });
    if (!res.ok) return;
    const json = await res.json();
    setWorkflows(json.workflows ?? []);
    setTasks(json.tasks ?? []);
    if (activeWorkflow) {
      const updated = (json.workflows ?? []).find((w: WorkflowRecord) => w.id === activeWorkflow.id);
      if (updated) setActiveWorkflow(updated);
    }
  }

  function applyTemplate(templateId: string) {
    const tpl = WORKFLOW_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setName(tpl.name);
    setDescription(tpl.description);
    setMode(tpl.mode);
    setSteps(
      tpl.tasks.map((t, i) => ({
        localId: uid(),
        agent_id: agents[i]?.id ?? agents[0]?.id ?? "",
        role_label: t.role_label,
        prompt: t.prompt,
      }))
    );
    setTab("runner");
    setErrorMsg(null);
  }

  function addStep() {
    if (steps.length >= 6) return;
    const letter = String.fromCharCode(65 + steps.length);
    setSteps((prev) => [
      ...prev,
      {
        localId: uid(),
        agent_id: agents[prev.length % Math.max(1, agents.length)]?.id ?? "",
        role_label: `Agent ${letter} · Specialist`,
        prompt: "",
      },
    ]);
  }

  function removeStep(localId: string) {
    if (steps.length <= 1) return;
    setSteps((prev) => prev.filter((s) => s.localId !== localId));
  }

  function updateStep(localId: string, patch: Partial<DraftStep>) {
    setSteps((prev) => prev.map((s) => (s.localId === localId ? { ...s, ...patch } : s)));
  }

  async function handleCreateAndRun(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const validSteps = steps.filter((s) => s.prompt.trim().length > 0);
    if (validSteps.length === 0) {
      setErrorMsg("Enter a task prompt for at least one agent.");
      return;
    }
    if (executionKind === "byok_live" && !ephemeralApiKey.trim()) {
      setErrorMsg("Enter an ephemeral API key for BYOK Live mode, or switch to Context Pilot ($0).");
      return;
    }

    setRunning(true);
    try {
      const createRes = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || "Untitled Workflow",
          description: description.trim(),
          mode,
          execution_kind: executionKind,
          tasks: validSteps.map((s, idx) => ({
            agent_id: s.agent_id || null,
            role_label: s.role_label.trim() || `Agent ${idx + 1}`,
            prompt: s.prompt.trim(),
            step_order: idx + 1,
          })),
        }),
      });
      const createJson = await createRes.json().catch(() => ({}));
      if (!createRes.ok || !createJson.workflow?.id) {
        throw new Error(createJson.error ?? "Failed to create workflow.");
      }

      const wfId: string = createJson.workflow.id;
      const runRes = await fetch(`/api/workflows/${wfId}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          execution_kind: executionKind,
          ...(executionKind === "byok_live" ? { api_key: ephemeralApiKey.trim() } : {}),
        }),
      });
      const runJson = await runRes.json().catch(() => ({}));
      if (!runRes.ok) {
        throw new Error(runJson.error ?? "Workflow execution failed.");
      }

      await refreshAll();
      const freshRes = await fetch(`/api/workflows/${wfId}`, { cache: "no-store" });
      if (freshRes.ok) {
        const freshJson = await freshRes.json();
        setActiveWorkflow(freshJson.workflow ?? createJson.workflow);
      }
      // Clear ephemeral key from memory field if desired? Keep until user clears for repeat runs, never persist to localStorage.
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not run workflow.");
    } finally {
      setRunning(false);
    }
  }

  async function handleRerun(wf: WorkflowRecord) {
    setErrorMsg(null);
    setRunningWfId(wf.id);
    try {
      const res = await fetch(`/api/workflows/${wf.id}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          execution_kind: wf.execution_kind,
          ...(wf.execution_kind === "byok_live" && ephemeralApiKey.trim()
            ? { api_key: ephemeralApiKey.trim() }
            : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Re-run failed.");
      await refreshAll();
      setTab("runner");
      const fresh = await fetch(`/api/workflows/${wf.id}`, { cache: "no-store" });
      if (fresh.ok) {
        const fj = await fresh.json();
        setActiveWorkflow(fj.workflow);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Re-run failed.");
    } finally {
      setRunningWfId(null);
    }
  }

  async function handleDelete(wfId: string) {
    const res = await fetch(`/api/workflows/${wfId}`, { method: "DELETE" });
    if (!res.ok) return;
    setWorkflows((prev) => prev.filter((w) => w.id !== wfId));
    setTasks((prev) => prev.filter((t) => t.workflow_id !== wfId));
    if (activeWorkflow?.id === wfId) setActiveWorkflow(null);
  }

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500);
    } catch {
      // ignore
    }
  }

  const filteredTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    return tasks.filter((t) => {
      if (taskFilter !== "all" && t.status !== taskFilter && t.firewall_status !== taskFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.role_label.toLowerCase().includes(q) ||
        t.agent_name.toLowerCase().includes(q) ||
        (t.workflow_name ?? "").toLowerCase().includes(q) ||
        t.prompt.toLowerCase().includes(q) ||
        t.output_text.toLowerCase().includes(q)
      );
    });
  }, [tasks, taskFilter, taskSearch]);

  const stats = useMemo(() => {
    const blocked = tasks.filter((t) => t.status === "blocked" || t.status === "held").length;
    const completed = tasks.filter((t) => t.status === "completed").length;
    const totalCost = workflows.reduce((sum, w) => sum + Number(w.total_cost_usd || 0), 0);
    return { workflows: workflows.length, tasks: tasks.length, completed, blocked, totalCost };
  }, [workflows, tasks]);

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Saved Workflows", value: stats.workflows, icon: Workflow, tone: "text-brand" },
          { label: "Total Agent Tasks", value: stats.tasks, icon: Layers, tone: "text-ink" },
          { label: "Completed Runs", value: stats.completed, icon: CheckCircle2, tone: "text-mint" },
          { label: "Blocked / Held", value: stats.blocked, icon: ShieldAlert, tone: "text-crimson" },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="glass-card rounded-2xl p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-ink-subtle">
                  {kpi.label}
                </span>
                <Icon className={`w-4 h-4 ${kpi.tone}`} />
              </div>
              <div className={`text-2xl font-black tabular ${kpi.tone}`}>{kpi.value}</div>
            </div>
          );
        })}
      </div>

      {masterKillActive && (
        <div role="alert" className="rounded-2xl border border-crimson/50 bg-crimson/12 p-4 flex items-start gap-3 text-sm text-crimson">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <strong>Global Master Kill Switch is ON.</strong> Every workflow task will be immediately stopped by KillLatch until you re-arm the firewall in{" "}
            <Link href="/dashboard" className="underline font-bold">
              Command Center
            </Link>
            .
          </div>
        </div>
      )}

      {/* 3-Tab Switcher */}
      <div
        role="tablist"
        aria-label="Workflow studio views"
        className="grid grid-cols-3 rounded-2xl bg-surface border border-line p-1 gap-1"
      >
        {[
          { id: "runner" as const, label: "Dual-Agent Runner", short: "Runner", icon: Zap },
          { id: "tasks" as const, label: `All Tasks (${tasks.length})`, short: `Tasks (${tasks.length})`, icon: Layers },
          { id: "templates" as const, label: "Templates & Flows", short: "Templates", icon: Sparkles },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`min-h-11 rounded-xl px-2 sm:px-4 py-2 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                active ? "btn-orange" : "text-ink-muted hover:text-ink hover:bg-subtle"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{t.label}</span>
              <span className="sm:hidden truncate">{t.short}</span>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div role="alert" className="rounded-xl border border-crimson/40 bg-crimson/12 p-3.5 text-sm text-crimson flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* TAB 1: DUAL-AGENT RUNNER */}
      {tab === "runner" && (
        <div className="space-y-6">
          <form onSubmit={handleCreateAndRun} className="glass-card rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-ink">Run Multi-Agent Workflow</h2>
                <p className="text-xs text-ink-muted">
                  Assign specific prompts to 2+ agents. Every step passes through KillLatch Kill Switch, Secret Blocker, Injection Shield &amp; PII Redactor.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setMode("parallel")}
                  className={`min-h-9 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer transition ${
                    mode === "parallel"
                      ? "border-brand bg-brand/15 text-brand"
                      : "border-line bg-subtle text-ink-muted hover:text-ink"
                  }`}
                >
                  Parallel (Simultaneous)
                </button>
                <button
                  type="button"
                  onClick={() => setMode("sequential")}
                  className={`min-h-9 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer transition ${
                    mode === "sequential"
                      ? "border-brand bg-brand/15 text-brand"
                      : "border-line bg-subtle text-ink-muted hover:text-ink"
                  }`}
                >
                  Sequential (A → B Handoff)
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="wf-name" className="text-[11px] font-mono font-bold uppercase tracking-wider text-ink-subtle">
                  Workflow Name
                </label>
                <input
                  id="wf-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="wf-desc" className="text-[11px] font-mono font-bold uppercase tracking-wider text-ink-subtle">
                  Execution Engine
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setExecutionKind("context_pilot")}
                    className={`min-h-10 rounded-xl border px-2.5 text-xs font-bold cursor-pointer transition ${
                      executionKind === "context_pilot"
                        ? "border-mint/60 bg-mint/12 text-mint"
                        : "border-line bg-canvas text-ink-muted"
                    }`}
                  >
                    Context Pilot ($0)
                  </button>
                  <button
                    type="button"
                    onClick={() => setExecutionKind("byok_live")}
                    className={`min-h-10 rounded-xl border px-2.5 text-xs font-bold cursor-pointer transition ${
                      executionKind === "byok_live"
                        ? "border-brand/60 bg-brand/12 text-brand"
                        : "border-line bg-canvas text-ink-muted"
                    }`}
                  >
                    BYOK Live LLM
                  </button>
                </div>
              </div>
            </div>

            {executionKind === "byok_live" && (
              <div className="rounded-2xl border border-brand/30 bg-brand/8 p-3.5 space-y-2">
                <label htmlFor="wf-byok" className="flex items-center gap-1.5 text-xs font-bold text-brand">
                  <KeyRound className="w-3.5 h-3.5" />
                  Ephemeral Provider API Key (RAM only — never saved or logged)
                </label>
                <input
                  id="wf-byok"
                  type="password"
                  autoComplete="off"
                  value={ephemeralApiKey}
                  onChange={(e) => setEphemeralApiKey(e.target.value)}
                  placeholder="sk-... / gsk_... / or-..."
                  className="w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 font-mono text-xs text-ink focus:border-brand focus:outline-none"
                />
              </div>
            )}

            {/* Agent Step Cards */}
            <div className="grid md:grid-cols-2 gap-4">
              {steps.map((step, idx) => (
                <div
                  key={step.localId}
                  className="rounded-2xl border border-line bg-subtle/50 p-4 space-y-3 relative"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-7 w-7 rounded-lg bg-brand/15 border border-brand/35 text-brand font-mono font-black text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={step.role_label}
                        onChange={(e) => updateStep(step.localId, { role_label: e.target.value })}
                        aria-label={`Step ${idx + 1} role label`}
                        className="bg-transparent font-bold text-sm text-ink focus:outline-none border-b border-transparent focus:border-brand min-w-0 w-full"
                      />
                    </div>
                    {steps.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeStep(step.localId)}
                        aria-label="Remove agent step"
                        className="text-ink-subtle hover:text-crimson p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle">
                      Assigned Agent Policy
                    </label>
                    <select
                      value={step.agent_id}
                      onChange={(e) => updateStep(step.localId, { agent_id: e.target.value })}
                      className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                    >
                      <option value="">Default KillLatch Shields (Zero-Key Slot)</option>
                      {agents.map((ag) => (
                        <option key={ag.id} value={ag.id}>
                          {ag.name} ({ag.provider} · {ag.default_model}){ag.kill_switch ? " [KILLED]" : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle">
                      Task Prompt
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={step.prompt}
                      onChange={(e) => updateStep(step.localId, { prompt: e.target.value })}
                      placeholder={`Give ${step.role_label} its specific task...`}
                      className="w-full rounded-xl border border-line bg-canvas p-3 text-xs sm:text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none resize-y"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap gap-2">
                {steps.length < 6 && (
                  <button
                    type="button"
                    onClick={addStep}
                    className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-line bg-subtle hover:border-brand/50 px-4 text-xs font-bold text-ink cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Add Agent Step ({steps.length}/6)
                  </button>
                )}
                {agents.length === 0 && (
                  <Link
                    href="/agents"
                    className="min-h-11 inline-flex items-center gap-1.5 rounded-xl border border-brand/35 bg-brand/10 px-4 text-xs font-bold text-brand"
                  >
                    <Bot className="w-4 h-4" />
                    Create Custom Agents
                  </Link>
                )}
              </div>

              <button
                type="submit"
                disabled={running}
                className="min-h-11 inline-flex items-center justify-center gap-2 rounded-xl btn-orange px-6 py-2.5 text-sm font-black cursor-pointer disabled:opacity-60"
              >
                {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                {running ? "Running Through Firewall..." : `Run ${steps.length} Agent${steps.length > 1 ? "s" : ""}`}
              </button>
            </div>
          </form>

          {/* Latest Active Workflow Result Lanes */}
          {activeWorkflow && (
            <div className="glass-card-strong rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black text-ink">{activeWorkflow.name}</h3>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase ${STATUS_BADGE[activeWorkflow.status] ?? STATUS_BADGE.draft}`}>
                      {activeWorkflow.status}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-ink-subtle mt-0.5">
                    {activeWorkflow.mode.toUpperCase()} · {activeWorkflow.execution_kind === "byok_live" ? "BYOK LIVE" : "CONTEXT PILOT ($0)"} · Runs: {activeWorkflow.run_count} · Tokens: {activeWorkflow.total_tokens} · Cost: ${Number(activeWorkflow.total_cost_usd || 0).toFixed(5)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRerun(activeWorkflow)}
                  disabled={runningWfId === activeWorkflow.id}
                  className="min-h-10 inline-flex items-center gap-1.5 rounded-xl border border-brand/45 bg-brand/12 px-4 text-xs font-bold text-brand cursor-pointer hover:bg-brand/20"
                >
                  {runningWfId === activeWorkflow.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  Re-run
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {activeWorkflow.tasks.map((t) => (
                  <div key={t.id} className="rounded-2xl border border-line bg-canvas p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-ink truncate">{t.role_label}</div>
                        <div className="text-[11px] font-mono text-ink-subtle truncate">
                          {t.agent_name} · {t.latency_ms}ms · {t.tokens_used} tok
                        </div>
                      </div>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold uppercase shrink-0 ${STATUS_BADGE[t.firewall_status] ?? STATUS_BADGE.PENDING}`}>
                        {t.firewall_status}
                      </span>
                    </div>

                    {t.rule_triggered && (
                      <div className="rounded-lg border border-brand/30 bg-brand/10 px-2.5 py-1 text-[11px] font-mono text-brand break-all">
                        Rule: {t.rule_triggered}
                      </div>
                    )}

                    <pre className="rounded-xl border border-line bg-surface p-3 text-[11px] font-mono text-ink-muted whitespace-pre-wrap break-words max-h-60 overflow-y-auto">
                      {t.output_text || "No output yet — run the workflow to generate."}
                    </pre>

                    <button
                      type="button"
                      onClick={() => copyText(t.id, t.output_text)}
                      className="min-h-9 inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-3 text-xs font-semibold text-ink hover:border-brand/50 cursor-pointer"
                    >
                      {copiedId === t.id ? <Check className="w-3.5 h-3.5 text-mint" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedId === t.id ? "Copied" : "Copy Output / Handoff"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ALL TASKS MONITOR */}
      {tab === "tasks" && (
        <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-ink">All Agent Tasks Monitor</h2>
              <p className="text-xs text-ink-muted">
                Every prompt, handoff, firewall verdict, token count, and cost across all your workflows.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={taskSearch}
                  onChange={(e) => setTaskSearch(e.target.value)}
                  placeholder="Search tasks..."
                  className="rounded-xl border border-line bg-canvas pl-8 pr-3 py-2 text-xs text-ink focus:border-brand focus:outline-none w-44"
                />
              </div>
              <select
                value={taskFilter}
                onChange={(e) => setTaskFilter(e.target.value)}
                aria-label="Filter task status"
                className="rounded-xl border border-line bg-canvas px-3 py-2 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="blocked">Blocked</option>
                <option value="held">Held</option>
                <option value="REDACTED">PII Redacted</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line p-8 text-center space-y-2">
              <Clock3 className="w-7 h-7 text-ink-subtle mx-auto" />
              <p className="text-sm font-bold text-ink">No tasks match yet</p>
              <p className="text-xs text-ink-muted">Run a workflow in the Dual-Agent Runner to populate your live task monitor.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredTasks.map((t) => {
                const open = expandedTaskId === t.id;
                return (
                  <div key={t.id} className="rounded-2xl border border-line bg-canvas overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setExpandedTaskId(open ? null : t.id)}
                      className="w-full p-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-subtle/40 transition cursor-pointer"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-ink">{t.role_label}</span>
                          <span className="text-[11px] font-mono text-ink-subtle truncate">
                            {t.workflow_name} · Step {t.step_order}
                          </span>
                        </div>
                        <div className="text-xs text-ink-muted truncate max-w-xl">
                          {t.prompt}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        <span className="text-[11px] font-mono text-ink-subtle">{t.agent_name}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold uppercase ${STATUS_BADGE[t.firewall_status] ?? STATUS_BADGE.PENDING}`}>
                          {t.firewall_status}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold uppercase ${STATUS_BADGE[t.status] ?? STATUS_BADGE.queued}`}>
                          {t.status}
                        </span>
                      </div>
                    </button>
                    {open && (
                      <div className="border-t border-line p-4 bg-surface/50 space-y-3 text-xs">
                        <div className="flex flex-wrap gap-3 font-mono text-[11px] text-ink-subtle">
                          <span>Tokens: {t.tokens_used}</span>
                          <span>Cost: ${Number(t.cost_usd || 0).toFixed(6)}</span>
                          <span>Latency: {t.latency_ms}ms</span>
                          <span>Model: {t.model_used || "n/a"}</span>
                          {t.rule_triggered && <span className="text-brand">Rule: {t.rule_triggered}</span>}
                        </div>
                        <div>
                          <div className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle mb-1">Prompt</div>
                          <pre className="rounded-xl border border-line bg-canvas p-3 font-mono text-[11px] text-ink whitespace-pre-wrap break-words">
                            {t.prompt}
                          </pre>
                        </div>
                        <div>
                          <div className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle mb-1">Output / Firewall Verdict</div>
                          <pre className="rounded-xl border border-line bg-canvas p-3 font-mono text-[11px] text-ink-muted whitespace-pre-wrap break-words max-h-60 overflow-y-auto">
                            {t.output_text || "Pending"}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TEMPLATES & SAVED WORKFLOWS */}
      {tab === "templates" && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            {WORKFLOW_TEMPLATES.map((tpl) => (
              <div key={tpl.id} className="glass-card rounded-3xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-brand/35 bg-brand/12 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase text-brand">
                      {tpl.badge}
                    </span>
                    <span className="text-[10px] font-mono uppercase text-ink-subtle">
                      {tpl.mode} · {tpl.tasks.length} agents
                    </span>
                  </div>
                  <h3 className="text-base font-black text-ink">{tpl.name}</h3>
                  <p className="text-xs text-ink-muted leading-relaxed">{tpl.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => applyTemplate(tpl.id)}
                  className="min-h-10 inline-flex items-center justify-center gap-2 rounded-xl btn-orange px-4 text-xs font-bold cursor-pointer"
                >
                  Load Into Dual-Agent Runner
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-black text-ink">Saved Workflows ({workflows.length})</h3>
            {workflows.length === 0 ? (
              <p className="text-xs text-ink-muted">No saved workflows yet. Load a template or run your first pair of agents above.</p>
            ) : (
              <div className="space-y-2.5">
                {workflows.map((wf) => (
                  <div
                    key={wf.id}
                    className="rounded-2xl border border-line bg-canvas p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-ink truncate">{wf.name}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold uppercase ${STATUS_BADGE[wf.status] ?? STATUS_BADGE.draft}`}>
                          {wf.status}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-ink-subtle">
                        {wf.mode} · {wf.tasks.length} steps · {wf.run_count} run(s) · {wf.total_tokens} tok
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleRerun(wf)}
                        disabled={runningWfId === wf.id}
                        className="min-h-9 inline-flex items-center gap-1.5 rounded-xl border border-brand/45 bg-brand/10 px-3 text-xs font-bold text-brand cursor-pointer"
                      >
                        {runningWfId === wf.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                        Run
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveWorkflow(wf);
                          setTab("runner");
                        }}
                        className="min-h-9 inline-flex items-center gap-1 rounded-xl border border-line bg-subtle px-3 text-xs font-semibold text-ink cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(wf.id)}
                        aria-label={`Delete ${wf.name}`}
                        className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-xl border border-line bg-subtle text-ink-subtle hover:text-crimson hover:border-crimson/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
