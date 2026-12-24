"use client";

import { useEffect, useRef, useState } from "react";
import { X, Loader2, ShieldPlus, Save, Sparkles, SlidersHorizontal } from "lucide-react";
import { PROVIDER_LIST, PROVIDER_PRESETS } from "@/lib/providers";
import { BUILTIN_POLICY_BLUEPRINTS } from "@/lib/security-shields";
import {
  DEFAULT_BLOCKED_TOOLS,
  type AgentWithSpend,
  type CongestionMode,
  type PolicyTemplate,
  type ProviderId,
} from "@/lib/types";
import { parseBlockedToolsInput } from "@/lib/validation";

export function AgentModal({
  open,
  editingAgent,
  customPolicies = [],
  onClose,
  onSaved,
}: {
  open: boolean;
  editingAgent: AgentWithSpend | null;
  customPolicies?: PolicyTemplate[];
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
  const [hourlyBudgetUsd, setHourlyBudgetUsd] = useState(
    String(editingAgent?.hourly_budget_usd ?? "2.00")
  );
  const [dailyBudgetUsd, setDailyBudgetUsd] = useState(
    String(editingAgent?.daily_budget_usd ?? "5.00")
  );
  const [congestionMode, setCongestionMode] = useState<CongestionMode>(
    editingAgent?.congestion_mode ?? "strict"
  );
  const [blockedToolsText, setBlockedToolsText] = useState(
    (editingAgent?.blocked_tools ?? DEFAULT_BLOCKED_TOOLS).join(", ")
  );
  const [allowToolsText, setAllowToolsText] = useState(
    (editingAgent?.allow_tools ?? []).join(", ")
  );
  const [piiRedaction, setPiiRedaction] = useState(editingAgent?.pii_redaction ?? false);
  const [injectionGuard, setInjectionGuard] = useState(
    editingAgent?.prompt_injection_guard ?? true
  );
  const [maxTokens, setMaxTokens] = useState(
    editingAgent?.max_tokens_per_request ? String(editingAgent.max_tokens_per_request) : ""
  );
  const [customInPrice, setCustomInPrice] = useState(
    editingAgent?.custom_input_price_per_1m !== null &&
      editingAgent?.custom_input_price_per_1m !== undefined
      ? String(editingAgent.custom_input_price_per_1m)
      : ""
  );
  const [customOutPrice, setCustomOutPrice] = useState(
    editingAgent?.custom_output_price_per_1m !== null &&
      editingAgent?.custom_output_price_per_1m !== undefined
      ? String(editingAgent.custom_output_price_per_1m)
      : ""
  );
  const [showAdvanced, setShowAdvanced] = useState(Boolean(editingAgent));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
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

  function applyBlueprint(bp: {
    max_rpm: number;
    hourly_budget_usd: number;
    daily_budget_usd: number;
    blocked_tools: string[];
    allow_tools: string[];
    pii_redaction: boolean;
    prompt_injection_guard: boolean;
    max_tokens_per_request: number | null;
    congestion_mode: CongestionMode;
  }) {
    setMaxRpm(String(bp.max_rpm));
    setHourlyBudgetUsd(String(bp.hourly_budget_usd));
    setDailyBudgetUsd(String(bp.daily_budget_usd));
    setBlockedToolsText(bp.blocked_tools.join(", "));
    setAllowToolsText(bp.allow_tools.join(", "));
    setPiiRedaction(bp.pii_redaction);
    setInjectionGuard(bp.prompt_injection_guard);
    setMaxTokens(bp.max_tokens_per_request ? String(bp.max_tokens_per_request) : "");
    setCongestionMode(bp.congestion_mode);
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
        hourly_budget_usd: Number(hourlyBudgetUsd),
        daily_budget_usd: Number(dailyBudgetUsd),
        congestion_mode: congestionMode,
        blocked_tools: parseBlockedToolsInput(blockedToolsText),
        allow_tools: parseBlockedToolsInput(allowToolsText),
        pii_redaction: piiRedaction,
        prompt_injection_guard: injectionGuard,
        max_tokens_per_request: maxTokens.trim() ? Number(maxTokens) : null,
        custom_input_price_per_1m: customInPrice.trim() ? Number(customInPrice) : null,
        custom_output_price_per_1m: customOutPrice.trim() ? Number(customOutPrice) : null,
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
            hourly_budget_usd: Number(data.agent.hourly_budget_usd ?? 2),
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
              {editingAgent ? "Edit Protected Agent" : "Create Universal Protected Agent"}
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-ink-muted hover:text-white transition cursor-pointer"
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

          {/* One-tap Blueprint Loader */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              <Sparkles className="w-3.5 h-3.5 text-mint" aria-hidden="true" />
              Quick Blueprint Presets
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[...BUILTIN_POLICY_BLUEPRINTS, ...customPolicies].map((bp) => (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => applyBlueprint(bp)}
                  className="rounded-lg border border-violet/35 bg-violet/10 hover:bg-violet/25 px-2.5 py-1 text-[11px] font-semibold text-[#d6c5ff] transition cursor-pointer"
                >
                  {bp.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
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
                placeholder="Support Bot / Antigravity Guard"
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
                placeholder="Handles coding, MCP tools, or support"
                className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3.5 py-2.5 text-sm text-white placeholder:text-ink-subtle focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="ag-provider" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted whitespace-nowrap">
                LLM Provider (14)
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
                Custom Base URL (Ollama / vLLM / LiteLLM / OpenAI-Compatible)
              </label>
              <input
                id="ag-custom-url"
                type="url"
                required
                value={upstreamBaseUrl}
                onChange={(e) => setUpstreamBaseUrl(e.target.value)}
                placeholder="https://api.example.com/v1"
                className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-ink-subtle focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
              />
            </div>
          )}

          {/* Congestion & Payment Rate Controls */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="ag-rpm" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Max RPM
              </label>
              <input
                id="ag-rpm"
                type="number"
                required
                min={1}
                max={1000}
                value={maxRpm}
                onChange={(e) => setMaxRpm(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3 py-2 text-sm font-mono text-white focus:border-violet focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ag-hourly" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                $/Hour Cap
              </label>
              <input
                id="ag-hourly"
                type="number"
                required
                min={0}
                max={100000}
                step="0.01"
                value={hourlyBudgetUsd}
                onChange={(e) => setHourlyBudgetUsd(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3 py-2 text-sm font-mono text-white focus:border-violet focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ag-budget" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                $/Day Cap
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
                className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3 py-2 text-sm font-mono text-white focus:border-violet focus:outline-none"
              />
            </div>
          </div>

          {/* Blocked Tool Rules */}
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
              className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3.5 py-2 text-sm font-mono text-white placeholder:text-ink-subtle focus:border-violet focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {["delete_", "refund_", "transfer_", "drop_table", "wire_", "exec_", "ban_", "send_email", "rm_rf", "force_push"].map(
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
          </div>

          {/* Security Shields Toggles */}
          <div className="grid sm:grid-cols-2 gap-2.5">
            <label className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#080C24]/70 px-3.5 py-2.5 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-white">Prompt Injection Shield</div>
                <div className="text-[11px] text-ink-subtle">Blocks jailbreaks &amp; secret leaks</div>
              </div>
              <input
                type="checkbox"
                checked={injectionGuard}
                onChange={(e) => setInjectionGuard(e.target.checked)}
                className="ag-switch ag-switch-mint"
              />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#080C24]/70 px-3.5 py-2.5 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-white">PII Redaction</div>
                <div className="text-[11px] text-ink-subtle">Masks email, SSN, card, phone</div>
              </div>
              <input
                type="checkbox"
                checked={piiRedaction}
                onChange={(e) => setPiiRedaction(e.target.checked)}
                className="ag-switch ag-switch-mint"
              />
            </label>
          </div>

          {/* Advanced Congestion & Custom Pricing */}
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c4b5fd] hover:text-white cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            {showAdvanced ? "Hide" : "Show"} Advanced Congestion, Allowlist &amp; Custom Model Pricing
          </button>

          {showAdvanced && (
            <div className="rounded-2xl border border-white/10 bg-[#06091E] p-4 space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="ag-congestion" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Congestion Policy
                  </label>
                  <select
                    id="ag-congestion"
                    value={congestionMode}
                    onChange={(e) => setCongestionMode(e.target.value as CongestionMode)}
                    className="w-full rounded-xl border border-white/15 bg-[#0A0F2C] px-3 py-2 text-xs text-white"
                  >
                    <option value="strict">Strict (Hard stop at 100% Max RPM)</option>
                    <option value="burst_grace">Burst Grace (+25% short burst cushion)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="ag-max-tokens" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Max Output Tokens Clamp
                  </label>
                  <input
                    id="ag-max-tokens"
                    type="number"
                    min={16}
                    max={128000}
                    value={maxTokens}
                    onChange={(e) => setMaxTokens(e.target.value)}
                    placeholder="Optional (e.g. 1024)"
                    className="w-full rounded-xl border border-white/15 bg-[#0A0F2C] px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="ag-allow" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Allowlisted Tool Prefixes (Override Blocks)
                </label>
                <input
                  id="ag-allow"
                  type="text"
                  value={allowToolsText}
                  onChange={(e) => setAllowToolsText(e.target.value)}
                  placeholder="read_file, search_faq, get_order"
                  className="w-full rounded-xl border border-white/15 bg-[#0A0F2C] px-3 py-2 text-xs font-mono text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="ag-pin" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Custom $/1M Input Tok
                  </label>
                  <input
                    id="ag-pin"
                    type="number"
                    min={0}
                    step="0.01"
                    value={customInPrice}
                    onChange={(e) => setCustomInPrice(e.target.value)}
                    placeholder="0 for Ollama / auto"
                    className="w-full rounded-xl border border-white/15 bg-[#0A0F2C] px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="ag-pout" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Custom $/1M Output Tok
                  </label>
                  <input
                    id="ag-pout"
                    type="number"
                    min={0}
                    step="0.01"
                    value={customOutPrice}
                    onChange={(e) => setCustomOutPrice(e.target.value)}
                    placeholder="0 for Ollama / auto"
                    className="w-full rounded-xl border border-white/15 bg-[#0A0F2C] px-3 py-2 text-xs font-mono text-white"
                  />
                </div>
              </div>
            </div>
          )}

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
