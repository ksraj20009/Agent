"use client";

import { useEffect, useRef, useState } from "react";
import { X, Loader2, ShieldPlus, Save } from "lucide-react";
import { PROVIDER_LIST, PROVIDER_PRESETS } from "@/lib/providers";
import { DEFAULT_BLOCKED_TOOLS, type AgentWithSpend, type ProviderId } from "@/lib/types";
import { parseBlockedToolsInput } from "@/lib/validation";

export function AgentModal({
  open,
  editingAgent,
  onClose,
  onSaved,
}: {
  open: boolean;
  editingAgent: AgentWithSpend | null;
  onClose: () => void;
  onSaved: (agent: AgentWithSpend, isEdit: boolean) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [name, setName] = useState(editingAgent?.name ?? "");
  const [description, setDescription] = useState(editingAgent?.description ?? "");
  const [provider, setProvider] = useState<ProviderId>(editingAgent?.provider ?? "openai");
  const [upstreamBaseUrl, setUpstreamBaseUrl] = useState(editingAgent?.upstream_base_url ?? "");
  const [defaultModel, setDefaultModel] = useState(
    editingAgent?.default_model ?? PROVIDER_PRESETS.openai.defaultModel
  );
  const [maxRpm, setMaxRpm] = useState(String(editingAgent?.max_rpm ?? 30));
  const [dailyBudgetUsd, setDailyBudgetUsd] = useState(
    String(editingAgent?.daily_budget_usd ?? "5.00")
  );
  const [blockedToolsText, setBlockedToolsText] = useState(
    (editingAgent?.blocked_tools ?? DEFAULT_BLOCKED_TOOLS).join(", ")
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleProviderChange(nextProvider: ProviderId) {
    setProvider(nextProvider);
    if (!editingAgent || editingAgent.provider !== nextProvider) {
      setDefaultModel(PROVIDER_PRESETS[nextProvider].defaultModel);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);

    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        provider,
        upstream_base_url: provider === "custom" ? upstreamBaseUrl.trim() : null,
        default_model: defaultModel.trim(),
        max_rpm: Number(maxRpm),
        daily_budget_usd: Number(dailyBudgetUsd),
        blocked_tools: parseBlockedToolsInput(blockedToolsText),
      };

      const url = editingAgent ? `/api/agents/${editingAgent.id}` : "/api/agents";
      const method = editingAgent ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to save agent.");
      }

      const savedAgent: AgentWithSpend = editingAgent
        ? {
            ...editingAgent,
            ...data.agent,
            daily_budget_usd: Number(data.agent.daily_budget_usd),
          }
        : data.agent;

      onSaved(savedAgent, Boolean(editingAgent));
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save agent.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="agent-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => onClose()}
    >
      <div className="glass-card-strong rounded-3xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 bg-[#080C24]/90">
          <div className="flex items-center gap-2.5">
            <ShieldPlus className="w-5 h-5 text-mint" aria-hidden="true" />
            <h1 id="agent-modal-title" className="text-lg font-bold text-white">
              {editingAgent ? "Edit Agent Profile" : "Create Protected Agent"}
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-ink-muted hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-crimson/50 bg-crimson/10 p-3 text-sm text-[#ffc2cd]"
            >
              {errorMsg}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="ag-name" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Agent Name
            </label>
            <input
              id="ag-name"
              type="text"
              required
              maxLength={80}
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Support Bot, Coding Agent"
              className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3.5 py-2.5 text-sm text-white placeholder:text-ink-subtle focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ag-desc" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Purpose (Optional)
            </label>
            <input
              id="ag-desc"
              type="text"
              maxLength={400}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Handles billing inquiries and refund triage"
              className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3.5 py-2.5 text-sm text-white placeholder:text-ink-subtle focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="ag-provider" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Upstream Provider
              </label>
              <select
                id="ag-provider"
                value={provider}
                onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
                className="w-full rounded-xl border border-white/15 bg-[#080C24] px-3.5 py-2.5 text-sm text-white focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
              >
                {PROVIDER_LIST.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-ink-subtle">{PROVIDER_PRESETS[provider].docsHint}</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ag-model" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Default Model
              </label>
              <input
                id="ag-model"
                type="text"
                required
                value={defaultModel}
                onChange={(e) => setDefaultModel(e.target.value)}
                placeholder="gpt-4o-mini"
                className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-ink-subtle focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
              />
            </div>
          </div>

          {provider === "custom" && (
            <div className="space-y-1.5">
              <label htmlFor="ag-custom-url" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Custom Base URL (OpenAI-Compatible)
              </label>
              <input
                id="ag-custom-url"
                type="url"
                required
                value={upstreamBaseUrl}
                onChange={(e) => setUpstreamBaseUrl(e.target.value)}
                placeholder="https://api.together.xyz/v1"
                className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-ink-subtle focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="ag-rpm" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Max Requests / Min
              </label>
              <input
                id="ag-rpm"
                type="number"
                required
                min={1}
                max={1000}
                step={1}
                value={maxRpm}
                onChange={(e) => setMaxRpm(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3.5 py-2.5 text-sm font-mono text-white focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
              />
              <p className="text-[11px] text-ink-subtle">Blocks runaway loops (429)</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ag-budget" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Daily Budget Cap (USD)
              </label>
              <input
                id="ag-budget"
                type="number"
                required
                min={0}
                max={100000}
                step="0.01"
                value={dailyBudgetUsd}
                onChange={(e) => setDailyBudgetUsd(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3.5 py-2.5 text-sm font-mono text-white focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
              />
              <p className="text-[11px] text-ink-subtle">Hard daily ceiling (429)</p>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="ag-tools" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Blocked High-Risk Tool / Keyword Prefixes
            </label>
            <textarea
              id="ag-tools"
              rows={2}
              value={blockedToolsText}
              onChange={(e) => setBlockedToolsText(e.target.value)}
              placeholder="delete_, refund_, transfer_, drop_table"
              className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-ink-subtle focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
            />
            <div className="flex flex-wrap gap-1.5" aria-label="Preset high-risk rules">
              {["delete_", "refund_", "transfer_", "drop_table", "wire_", "exec_", "ban_", "send_email"].map(
                (preset) => {
                  const active = parseBlockedToolsInput(blockedToolsText).includes(preset);
                  return (
                    <button
                      key={preset}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        const current = parseBlockedToolsInput(blockedToolsText);
                        const next = active
                          ? current.filter((item) => item !== preset)
                          : [...current, preset];
                        setBlockedToolsText(next.join(", "));
                      }}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-mono transition cursor-pointer ${
                        active
                          ? "border-amber/60 bg-amber/20 text-amber"
                          : "border-white/10 bg-white/[0.04] text-ink-subtle hover:text-white"
                      }`}
                    >
                      {active ? `− ${preset}` : `+ ${preset}`}
                    </button>
                  );
                }
              )}
            </div>
            <p className="text-[11px] text-ink-subtle">
              Tap chips or type comma-separated prefixes. Matching incoming/outgoing tool calls are held in Pending Approvals.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-sm font-semibold text-ink transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet hover:bg-violet-hover disabled:opacity-60 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_22px_rgba(123,47,255,0.45)] transition cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4" aria-hidden="true" />
              )}
              {editingAgent ? "Save Changes" : "Create Agent"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
