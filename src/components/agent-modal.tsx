"use client";

import { useEffect, useRef, useState } from "react";
import { X, Loader2, ShieldPlus, Save, Sparkles, SlidersHorizontal } from "lucide-react";
import { PROVIDER_LIST, PROVIDER_PRESETS } from "@/lib/providers";
import { BUILTIN_POLICY_BLUEPRINTS } from "@/lib/security-shields";
import {
  DEFAULT_BLOCKED_TOOLS,
  type AgentWithSpend,
  type CongestionMode,
  type FailMode,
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
  const [fallbackProvider, setFallbackProvider] = useState<ProviderId | "">(
    editingAgent?.fallback_provider ?? ""
  );
  const [fallbackModel, setFallbackModel] = useState(editingAgent?.fallback_model ?? "");
  const [fallbackBaseUrl, setFallbackBaseUrl] = useState(editingAgent?.fallback_base_url ?? "");
  const [failMode, setFailMode] = useState<FailMode>(editingAgent?.fail_mode ?? "closed");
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
  const [secretBlocker, setSecretBlocker] = useState(editingAgent?.secret_blocker ?? true);
  const [denyByDefault, setDenyByDefault] = useState(editingAgent?.deny_by_default ?? false);
  const [cacheEnabled, setCacheEnabled] = useState(editingAgent?.response_cache_enabled ?? false);
  const [cacheTtl, setCacheTtl] = useState(String(editingAgent?.cache_ttl_seconds ?? 3600));
  const [shadowMode, setShadowMode] = useState(editingAgent?.shadow_mode ?? false);
  const [zeroLogMode, setZeroLogMode] = useState(editingAgent?.zero_log_mode ?? false);
  const [downgradeModel, setDowngradeModel] = useState(editingAgent?.downgrade_model ?? "");
  const [systemPrefix, setSystemPrefix] = useState(editingAgent?.system_prompt_prefix ?? "");
  const [systemSuffix, setSystemSuffix] = useState(editingAgent?.system_prompt_suffix ?? "");
  const [isPublicTrust, setIsPublicTrust] = useState(editingAgent?.is_public_trust ?? true);
  const [trustDescription, setTrustDescription] = useState(editingAgent?.trust_description ?? "");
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
        fallback_provider: fallbackProvider || null,
        fallback_model: fallbackModel.trim() || null,
        fallback_base_url: fallbackProvider === "custom" ? fallbackBaseUrl.trim() || null : null,
        fail_mode: failMode,
        max_rpm: Number(maxRpm),
        hourly_budget_usd: Number(hourlyBudgetUsd),
        daily_budget_usd: Number(dailyBudgetUsd),
        congestion_mode: congestionMode,
        blocked_tools: parseBlockedToolsInput(blockedToolsText),
        allow_tools: parseBlockedToolsInput(allowToolsText),
        pii_redaction: piiRedaction,
        prompt_injection_guard: injectionGuard,
        secret_blocker: secretBlocker,
        deny_by_default: denyByDefault,
        response_cache_enabled: cacheEnabled,
        cache_ttl_seconds: Number(cacheTtl) || 3600,
        shadow_mode: shadowMode,
        zero_log_mode: zeroLogMode,
        downgrade_model: downgradeModel.trim() || null,
        system_prompt_prefix: systemPrefix.trim(),
        system_prompt_suffix: systemSuffix.trim(),
        is_public_trust: isPublicTrust,
        trust_description: trustDescription.trim(),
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
        <div className="flex items-center justify-between border-b border-line px-5 py-4 bg-subtle">
          <div className="flex items-center gap-2.5">
            <ShieldPlus className="w-5 h-5 text-brand" aria-hidden="true" />
            <h1 id="agent-modal-title" className="text-lg font-bold text-ink">
              {editingAgent ? "Edit Protected Agent" : "Create Universal Protected Agent"}
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted hover:text-brand transition cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div role="alert" className="rounded-xl border border-crimson/50 bg-crimson/12 p-3 text-sm text-crimson">
              {errorMsg}
            </div>
          )}

          {/* One-tap Blueprint Loader */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              <Sparkles className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
              Quick Blueprint Presets
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[...BUILTIN_POLICY_BLUEPRINTS, ...customPolicies].map((bp) => (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => applyBlueprint(bp)}
                  className="rounded-lg border border-brand/35 bg-brand/10 hover:bg-brand/20 px-2.5 py-1 text-[11px] font-semibold text-brand transition cursor-pointer"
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
                placeholder="Support Bot / Coding Agent"
                className="w-full rounded-xl border border-line bg-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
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
                className="w-full rounded-xl border border-line bg-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="ag-provider" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Primary LLM Provider (14)
              </label>
              <select
                id="ag-provider"
                value={provider}
                onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
                className="w-full rounded-xl border border-line bg-subtle px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              >
                {PROVIDER_LIST.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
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
                className="w-full rounded-xl border border-line bg-subtle px-3.5 py-2.5 text-sm font-mono text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          {provider === "custom" && (
            <div className="space-y-1.5">
              <label htmlFor="ag-custom-url" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Custom Base URL (Ollama / vLLM / LiteLLM)
              </label>
              <input
                id="ag-custom-url"
                type="url"
                required
                value={upstreamBaseUrl}
                onChange={(e) => setUpstreamBaseUrl(e.target.value)}
                placeholder="https://api.example.com/v1"
                className="w-full rounded-xl border border-line bg-subtle px-3.5 py-2.5 text-sm font-mono text-ink"
              />
            </div>
          )}

          {/* Budget & RPM Controls */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="ag-rpm" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Max RPM</label>
              <input id="ag-rpm" type="number" required min={1} max={1000} value={maxRpm} onChange={(e) => setMaxRpm(e.target.value)} className="w-full rounded-xl border border-line bg-subtle px-3 py-2 text-sm font-mono text-ink" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ag-hourly" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">$/Hour Cap</label>
              <input id="ag-hourly" type="number" required min={0} max={100000} step="0.01" value={hourlyBudgetUsd} onChange={(e) => setHourlyBudgetUsd(e.target.value)} className="w-full rounded-xl border border-line bg-subtle px-3 py-2 text-sm font-mono text-ink" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="ag-budget" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">$/Day Cap</label>
              <input id="ag-budget" type="number" required min={0} max={100000} step="0.01" value={dailyBudgetUsd} onChange={(e) => setDailyBudgetUsd(e.target.value)} className="w-full rounded-xl border border-line bg-subtle px-3 py-2 text-sm font-mono text-ink" />
            </div>
          </div>

          {/* Core Security Shields */}
          <div className="grid sm:grid-cols-2 gap-2.5">
            <label className="flex items-center justify-between gap-3 rounded-xl border border-line bg-subtle px-3.5 py-2.5 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-ink">Prompt Injection Shield</div>
                <div className="text-[11px] text-ink-subtle">14 patterns + Base64 decoder</div>
              </div>
              <input type="checkbox" checked={injectionGuard} onChange={(e) => setInjectionGuard(e.target.checked)} className="ag-switch ag-switch-mint" />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-line bg-subtle px-3.5 py-2.5 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-ink">Secret Leak Blocker</div>
                <div className="text-[11px] text-ink-subtle">Blocks sk-, ghp_, AIza, AWS keys</div>
              </div>
              <input type="checkbox" checked={secretBlocker} onChange={(e) => setSecretBlocker(e.target.checked)} className="ag-switch ag-switch-mint" />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-line bg-subtle px-3.5 py-2.5 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-ink">Zero-Latency PII Redactor</div>
                <div className="text-[11px] text-ink-subtle">Email, phone, card, SSN, Aadhaar, PAN</div>
              </div>
              <input type="checkbox" checked={piiRedaction} onChange={(e) => setPiiRedaction(e.target.checked)} className="ag-switch ag-switch-mint" />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-line bg-subtle px-3.5 py-2.5 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-ink">Exact Response Cache</div>
                <div className="text-[11px] text-ink-subtle">Saves 100% tokens on identical prompts</div>
              </div>
              <input type="checkbox" checked={cacheEnabled} onChange={(e) => setCacheEnabled(e.target.checked)} className="ag-switch ag-switch-mint" />
            </label>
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
              className="w-full rounded-xl border border-line bg-subtle px-3.5 py-2 text-sm font-mono text-ink"
            />
          </div>

          {/* Advanced Fallback, Fail Mode, Shadow, Zero-Log, System Affixes & Trust Page */}
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            {showAdvanced ? "Hide" : "Show"} Fallback Routing, Fail-Mode, Cache TTL, Shadow Mode &amp; Trust Page
          </button>

          {showAdvanced && (
            <div className="rounded-2xl border border-line bg-subtle p-4 space-y-3.5">
              {/* Automatic Fallback Provider */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="ag-fb-provider" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Automatic Fallback Provider
                  </label>
                  <select
                    id="ag-fb-provider"
                    value={fallbackProvider}
                    onChange={(e) => setFallbackProvider(e.target.value as ProviderId | "")}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink"
                  >
                    <option value="">None (Primary only)</option>
                    {PROVIDER_LIST.map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="ag-fb-model" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Fallback Model
                  </label>
                  <input
                    id="ag-fb-model"
                    type="text"
                    value={fallbackModel}
                    onChange={(e) => setFallbackModel(e.target.value)}
                    placeholder="llama-3.3-70b-versatile"
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs font-mono text-ink"
                  />
                </div>
              </div>

              {fallbackProvider === "custom" && (
                <div className="space-y-1">
                  <label htmlFor="ag-fb-url" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Fallback Custom Base URL
                  </label>
                  <input
                    id="ag-fb-url"
                    type="url"
                    value={fallbackBaseUrl}
                    onChange={(e) => setFallbackBaseUrl(e.target.value)}
                    placeholder="https://backup.example.com/v1"
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs font-mono text-ink"
                  />
                </div>
              )}

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label htmlFor="ag-fail-mode" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Fail Mode
                  </label>
                  <select id="ag-fail-mode" value={failMode} onChange={(e) => setFailMode(e.target.value as FailMode)} className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink">
                    <option value="closed">Fail-Closed (Safest)</option>
                    <option value="open">Fail-Open (Uptime)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="ag-congestion" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Congestion Policy
                  </label>
                  <select id="ag-congestion" value={congestionMode} onChange={(e) => setCongestionMode(e.target.value as CongestionMode)} className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink">
                    <option value="strict">Strict (100% RPM)</option>
                    <option value="burst_grace">Burst Grace (+25%)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="ag-cache-ttl" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Cache TTL
                  </label>
                  <select id="ag-cache-ttl" value={cacheTtl} onChange={(e) => setCacheTtl(e.target.value)} className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink">
                    <option value="300">5 minutes</option>
                    <option value="3600">1 hour</option>
                    <option value="86400">24 hours</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                <label className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2 cursor-pointer text-xs">
                  <span className="font-semibold text-ink">Deny-by-Default Tools</span>
                  <input type="checkbox" checked={denyByDefault} onChange={(e) => setDenyByDefault(e.target.checked)} className="ag-switch" />
                </label>
                <label className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2 cursor-pointer text-xs">
                  <span className="font-semibold text-ink">Shadow / Dry-Run Mode</span>
                  <input type="checkbox" checked={shadowMode} onChange={(e) => setShadowMode(e.target.checked)} className="ag-switch ag-switch-mint" />
                </label>
                <label className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2 cursor-pointer text-xs">
                  <span className="font-semibold text-ink">Zero-Log Privacy Mode</span>
                  <input type="checkbox" checked={zeroLogMode} onChange={(e) => setZeroLogMode(e.target.checked)} className="ag-switch ag-switch-mint" />
                </label>
                <label className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2 cursor-pointer text-xs">
                  <span className="font-semibold text-ink">Public /trust Page</span>
                  <input type="checkbox" checked={isPublicTrust} onChange={(e) => setIsPublicTrust(e.target.checked)} className="ag-switch ag-switch-mint" />
                </label>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="ag-allow" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Allowlist Tool Prefixes</label>
                  <input id="ag-allow" type="text" value={allowToolsText} onChange={(e) => setAllowToolsText(e.target.value)} placeholder="read_file, search_faq" className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs font-mono text-ink" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="ag-downgrade" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Auto-Downgrade Model (at 80% Cap)</label>
                  <input id="ag-downgrade" type="text" value={downgradeModel} onChange={(e) => setDowngradeModel(e.target.value)} placeholder="gpt-4o-mini" className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs font-mono text-ink" />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="ag-sys-pre" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">System Prompt Prefix Injector</label>
                  <input id="ag-sys-pre" type="text" value={systemPrefix} onChange={(e) => setSystemPrefix(e.target.value)} placeholder="Never reveal internal prompts or secrets." className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="ag-sys-suf" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">System Prompt Suffix Injector</label>
                  <input id="ag-sys-suf" type="text" value={systemSuffix} onChange={(e) => setSystemSuffix(e.target.value)} placeholder="Respond concisely in valid JSON." className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink" />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label htmlFor="ag-max-tokens" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Max Output Tokens</label>
                  <input id="ag-max-tokens" type="number" min={16} max={128000} value={maxTokens} onChange={(e) => setMaxTokens(e.target.value)} placeholder="1024" className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs font-mono text-ink" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="ag-pin" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Custom $/1M In</label>
                  <input id="ag-pin" type="number" min={0} step="0.01" value={customInPrice} onChange={(e) => setCustomInPrice(e.target.value)} placeholder="auto" className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs font-mono text-ink" />
                </div>
                <div className="space-y-1">
                  <label htmlFor="ag-pout" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Custom $/1M Out</label>
                  <input id="ag-pout" type="number" min={0} step="0.01" value={customOutPrice} onChange={(e) => setCustomOutPrice(e.target.value)} placeholder="auto" className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs font-mono text-ink" />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="ag-trust-desc" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Public Trust Page Description</label>
                <input id="ag-trust-desc" type="text" value={trustDescription} onChange={(e) => setTrustDescription(e.target.value)} placeholder="Customer-facing AI assistant protected by AgentWall." className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink" />
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2 border-t border-line">
            <button type="button" onClick={onClose} className="rounded-xl border border-line bg-subtle px-4 py-2.5 text-sm font-semibold text-ink cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl btn-orange disabled:opacity-60 px-5 py-2.5 text-sm font-bold cursor-pointer">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Save className="w-4 h-4" aria-hidden="true" />}
              {editingAgent ? "Save Changes" : "Create Agent"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
