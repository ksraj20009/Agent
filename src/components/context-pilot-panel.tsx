"use client";

import { useState } from "react";
import {
  Sparkles,
  Copy,
  Check,
  Mic,
  MicOff,
  Save,
  ExternalLink,
  ListChecks,
  Trash2,
  Brain,
  MessageSquareReply,
  ShieldCheck,
  Loader2,
  Plus,
} from "lucide-react";
import {
  PLATFORM_LINKS,
  type ContextProfile,
  type GoalStep,
  type MemoryNote,
  type PromptIntent,
  type TargetPlatform,
} from "@/lib/context-engine";
import { PROMPT_TEMPLATES } from "@/lib/prompt-templates";

export interface PromptHistoryItem {
  id: string;
  intent: PromptIntent;
  target_platform: TargetPlatform;
  raw_prompt: string;
  enhanced_prompt: string;
  reply_excerpt: string | null;
  next_suggested_prompt: string | null;
  pii_redacted_count: number;
  created_at: string;
}

export interface GoalQueueItem {
  id: string;
  title: string;
  target_platform: TargetPlatform;
  steps: GoalStep[];
  status: "ACTIVE" | "COMPLETED" | "PAUSED";
  created_at: string;
}

export function ContextPilotPanel({
  initialProfile,
  initialHistory,
  initialGoals,
  onNotify,
}: {
  initialProfile: ContextProfile;
  initialHistory: PromptHistoryItem[];
  initialGoals: GoalQueueItem[];
  onNotify: (kind: "mint" | "crimson", msg: string) => void;
}) {
  const [subTab, setSubTab] = useState<"pilot" | "vault" | "goals" | "history">("pilot");

  const [profile, setProfile] = useState<ContextProfile>(initialProfile);
  const [history, setHistory] = useState<PromptHistoryItem[]>(initialHistory);
  const [goals, setGoals] = useState<GoalQueueItem[]>(initialGoals);

  // Pilot state
  const [rawPrompt, setRawPrompt] = useState("");
  const [platform, setPlatform] = useState<TargetPlatform>("chatgpt");
  const [enhancedPrompt, setEnhancedPrompt] = useState("");
  const [lastHistoryId, setLastHistoryId] = useState<string | null>(null);
  const [lastIntent, setLastIntent] = useState<PromptIntent>("planning");
  const [qualityScore, setQualityScore] = useState<number | null>(null);
  const [piiRedacted, setPiiRedacted] = useState(0);
  const [replyText, setReplyText] = useState("");
  const [nextPrompt, setNextPrompt] = useState("");
  const [listening, setListening] = useState(false);

  const [busy, setBusy] = useState(false);
  const [savingVault, setSavingVault] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newGoalTitle, setNewGoalTitle] = useState("");
  const [goalBusy, setGoalBusy] = useState(false);

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onNotify("crimson", "Clipboard blocked — select text and copy manually.");
    }
  }

  function startVoiceInput() {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) {
      onNotify("crimson", "Voice dictation not supported in this browser; type your prompt instead.");
      return;
    }
    const rec = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onend: () => void;
      onerror: () => void;
      start: () => void;
    };
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript ?? "";
      if (transcript) setRawPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    setListening(true);
    rec.start();
  }

  async function handleEnhance(e: React.FormEvent) {
    e.preventDefault();
    if (!rawPrompt.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "enhance", raw_prompt: rawPrompt.trim(), platform }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to enhance prompt.");
      setEnhancedPrompt(data.enhancedPrompt);
      setLastHistoryId(data.entry?.id ?? null);
      setLastIntent(data.intent);
      setQualityScore(data.qualityScore);
      setPiiRedacted(data.piiRedactedCount ?? 0);
      setNextPrompt("");
      if (data.entry) setHistory((prev) => [data.entry as PromptHistoryItem, ...prev].slice(0, 50));
      onNotify("mint", `Enhanced (${data.qualityScore}/100)! Review & paste safely.`);
    } catch (err) {
      onNotify("crimson", err instanceof Error ? err.message : "Enhancement failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAnalyzeReply() {
    if (!replyText.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "analyze",
          raw_prompt: rawPrompt.trim() || "Ongoing project task",
          platform,
          intent: lastIntent,
          reply_text: replyText.trim(),
          ...(lastHistoryId ? { history_id: lastHistoryId } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not analyze reply.");
      setNextPrompt(data.analysis.nextSuggestedPrompt);
      if (Array.isArray(data.memory_notes)) {
        setProfile((prev) => ({ ...prev, memory_notes: data.memory_notes as MemoryNote[] }));
      }
      onNotify("mint", `Saved ${data.analysis.newMemoryNotes.length} memory insight(s) & drafted follow-up!`);
    } catch (err) {
      onNotify("crimson", err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setBusy(false);
    }
  }

  async function saveVault(e: React.FormEvent) {
    e.preventDefault();
    setSavingVault(true);
    try {
      const res = await fetch("/api/context", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save Context Vault.");
      setProfile(data.profile as ContextProfile);
      onNotify("mint", "Context Vault synced to Supabase (RLS protected).");
    } catch (err) {
      onNotify("crimson", err instanceof Error ? err.message : "Could not save vault.");
    } finally {
      setSavingVault(false);
    }
  }

  async function createGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;
    setGoalBusy(true);
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newGoalTitle.trim(), target_platform: platform }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create goal plan.");
      setGoals((prev) => [data.goal as GoalQueueItem, ...prev]);
      setNewGoalTitle("");
      onNotify("mint", "Multi-step execution plan generated (₹0, no API keys)!");
    } catch (err) {
      onNotify("crimson", err instanceof Error ? err.message : "Could not build goal.");
    } finally {
      setGoalBusy(false);
    }
  }

  async function toggleGoalStep(goal: GoalQueueItem, stepId: string) {
    const nextSteps: GoalStep[] = goal.steps.map((s) =>
      s.id === stepId ? { ...s, status: s.status === "done" ? "pending" : "done" } : s
    );
    const res = await fetch(`/api/goals/${goal.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ steps: nextSteps }),
    });
    const data = await res.json();
    if (res.ok && data.goal) {
      setGoals((prev) => prev.map((g) => (g.id === goal.id ? (data.goal as GoalQueueItem) : g)));
    }
  }

  async function deleteGoal(goalId: string) {
    const res = await fetch(`/api/goals/${goalId}`, { method: "DELETE" });
    if (res.ok) setGoals((prev) => prev.filter((g) => g.id !== goalId));
  }

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-mint font-semibold">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>100% Free (Zero API Keys) &amp; 100% ToS-Safe — Never auto-clicks or risks account suspension.</span>
        </div>
        <span className="font-mono text-[10px] text-slate-500 uppercase tracking-wider shrink-0">
          Human-in-Control Mode
        </span>
      </div>

      {/* Subtabs */}
      <div className="flex items-center gap-1 overflow-x-auto ag-tablist pb-1">
        {(
          [
            { id: "pilot", label: "Enhance & Reply", icon: Sparkles },
            { id: "vault", label: `Context Vault (${profile.memory_notes?.length ?? 0})`, icon: Brain },
            { id: "goals", label: `Goal Queue (${goals.length})`, icon: ListChecks },
            { id: "history", label: `History (${history.length})`, icon: MessageSquareReply },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSubTab(item.id)}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              subTab === item.id
                ? "bg-violet border-violet text-white"
                : "bg-[#FFF8F2] border-orange-100 text-slate-600 hover:text-slate-900"
            }`}
          >
            <item.icon className="w-3.5 h-3.5" aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>

      {/* Subtab 1: Prompt Enhancer + Reply Analyzer */}
      {subTab === "pilot" && (
        <div className="grid lg:grid-cols-2 gap-4">
          <form onSubmit={handleEnhance} className="glass-card rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">Rough Prompt → Power Prompt</h2>
              <button
                type="button"
                onClick={startVoiceInput}
                aria-label="Voice dictation"
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  listening
                    ? "border-crimson bg-red-100 text-crimson"
                    : "border-slate-300 bg-slate-50 text-slate-600 hover:text-[#C2410C]"
                }`}
              >
                {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {listening ? "Listening…" : "Speak"}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(PLATFORM_LINKS) as TargetPlatform[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPlatform(key)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    platform === key
                      ? "bg-emerald-50 border-emerald-300 text-mint"
                      : "bg-[#FFF8F2] border-orange-100 text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {PLATFORM_LINKS[key].short}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                1-Tap Prompt Studio Templates (12)
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto ag-tablist pb-1">
                {PROMPT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setPlatform(tpl.platform);
                      setRawPrompt(tpl.rawPrompt);
                    }}
                    className="shrink-0 rounded-xl border border-orange-200 bg-[#FFF8F2] hover:bg-orange-100 hover:border-[#FF5500] px-2.5 py-1.5 text-[11px] font-bold text-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    <span className="text-[#FF5500] font-mono mr-1">{tpl.category}:</span>
                    {tpl.title}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={5}
              required
              value={rawPrompt}
              onChange={(e) => setRawPrompt(e.target.value)}
              placeholder="Talk naturally: e.g. 'build a dark mobile login page for my startup' or 'generate a cinematic product launch video for Instagram Reels'..."
              className="w-full rounded-xl border border-slate-300 bg-[#FFF8F2] p-3.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-violet focus:outline-none"
            />

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl btn-orange px-4 py-3 text-sm font-bold text-white cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Inject My Context &amp; Scrub PII (₹0)
            </button>

            <p className="text-[11px] text-slate-500">
              {PLATFORM_LINKS[platform].tip}
            </p>
          </form>

          {/* Enhanced Output + Open Platform */}
          <div className="glass-card rounded-2xl p-5 space-y-3.5 flex flex-col">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="text-base font-bold text-slate-900">Enhanced Prompt Ready</h2>
                {qualityScore !== null && (
                  <p className="text-[11px] font-mono text-mint">
                    Intent: {lastIntent.toUpperCase()} · Score: {qualityScore}/100
                    {piiRedacted > 0 ? ` · ${piiRedacted} PII/Key(s) scrubbed` : ""}
                  </p>
                )}
              </div>
              {enhancedPrompt && (
                <button
                  type="button"
                  onClick={() => copy(enhancedPrompt, "enhanced")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-mint text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                >
                  {copiedKey === "enhanced" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === "enhanced" ? "Copied!" : "Copy Prompt"}
                </button>
              )}
            </div>

            <pre className="flex-1 min-h-[160px] max-h-72 overflow-auto rounded-xl border border-orange-100 terminal-box p-3.5 text-xs font-mono text-zinc-100 whitespace-pre-wrap">
              {enhancedPrompt || "Your context-enriched prompt will appear here—ready to paste into ChatGPT, Claude, Gemini, Perplexity, Midjourney, Runway, or Antigravity."}
            </pre>

            {/* Safe Deep-Links */}
            <div className="flex flex-wrap gap-1.5">
              {(["chatgpt", "claude", "gemini", "perplexity"] as TargetPlatform[]).map((p) => (
                <a
                  key={p}
                  href={PLATFORM_LINKS[p].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-orange-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:text-slate-900 transition"
                >
                  Open {PLATFORM_LINKS[p].short}
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Reply Analyzer Loop */}
          <div className="lg:col-span-2 glass-card rounded-2xl p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">Paste AI Reply → Auto-Save Memory &amp; Draft Next Step</h2>
                <p className="text-xs text-slate-600">
                  The more replies you paste back, the smarter your Context Vault gets—automatically updating decisions &amp; preparing the next prompt.
                </p>
              </div>
              <button
                type="button"
                disabled={busy || !replyText.trim()}
                onClick={handleAnalyzeReply}
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet hover:bg-violet-hover disabled:opacity-50 px-4 py-2 text-xs font-bold text-white cursor-pointer shrink-0 self-start"
              >
                <MessageSquareReply className="w-3.5 h-3.5" />
                Analyze Reply &amp; Draft Next
              </button>
            </div>

            <textarea
              rows={3}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Paste what ChatGPT, Claude, Gemini, or Perplexity answered..."
              className="w-full rounded-xl border border-slate-300 bg-[#FFF8F2] p-3 text-xs font-mono text-slate-900 placeholder:text-slate-500"
            />

            {nextPrompt && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-mint font-bold">Auto-Drafted Next Follow-Up Prompt:</span>
                  <button
                    type="button"
                    onClick={() => copy(nextPrompt, "next")}
                    className="inline-flex items-center gap-1 rounded-lg bg-mint text-white px-3 py-1 text-xs font-bold cursor-pointer"
                  >
                    {copiedKey === "next" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    {copiedKey === "next" ? "Copied!" : "Copy Follow-Up"}
                  </button>
                </div>
                <pre className="rounded-xl border border-emerald-200 terminal-box p-3 text-xs font-mono text-emerald-950 whitespace-pre-wrap max-h-56 overflow-auto">
                  {nextPrompt}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subtab 2: Context Vault */}
      {subTab === "vault" && (
        <form onSubmit={saveVault} className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Your Personal Context Vault</h2>
              <p className="text-xs text-slate-600">Saved privately in Supabase (RLS). Automatically injected into every prompt you enhance.</p>
            </div>
            <button
              type="submit"
              disabled={savingVault}
              className="inline-flex items-center gap-1.5 rounded-xl bg-mint text-white px-4 py-2 text-xs font-bold cursor-pointer self-start"
            >
              {savingVault ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save Vault
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Your Role</label>
              <input
                value={profile.display_role}
                onChange={(e) => setProfile({ ...profile, display_role: e.target.value })}
                placeholder="Solo founder / CS student / creator"
                className="w-full rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Tech Stack / Favorite Tools</label>
              <input
                value={profile.tech_stack}
                onChange={(e) => setProfile({ ...profile, tech_stack: e.target.value })}
                placeholder="Next.js, Supabase, Vercel Free, Antigravity"
                className="w-full rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Core Goals</label>
              <textarea
                rows={2}
                value={profile.goals}
                onChange={(e) => setProfile({ ...profile, goals: e.target.value })}
                placeholder="Launch AgentWall globally at ₹0 capital"
                className="w-full rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Hard Constraints</label>
              <textarea
                rows={2}
                value={profile.constraints}
                onChange={(e) => setProfile({ ...profile, constraints: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Brand Voice / Tone</label>
              <input
                value={profile.brand_voice}
                onChange={(e) => setProfile({ ...profile, brand_voice: e.target.value })}
                placeholder="Direct, sharp, founder-friendly, zero fluff"
                className="w-full rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Image / Video Style</label>
              <input
                value={profile.image_video_style}
                onChange={(e) => setProfile({ ...profile, image_video_style: e.target.value })}
                placeholder="Deep navy #0A0F2C, electric violet, neon mint"
                className="w-full rounded-xl border border-slate-300 bg-[#FFF8F2] px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={profile.auto_pii_scrub}
              onChange={(e) => setProfile({ ...profile, auto_pii_scrub: e.target.checked })}
              className="ag-switch ag-switch-mint"
            />
            Automatically scrub emails, phones, SSNs, and API keys before enhancing prompts
          </label>

          {/* Auto-Captured Memory Notes */}
          <div className="border-t border-orange-100 pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">Remembered Decisions ({profile.memory_notes?.length ?? 0})</span>
              {(profile.memory_notes?.length ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => setProfile({ ...profile, memory_notes: [] })}
                  className="text-[11px] text-crimson hover:underline cursor-pointer"
                >
                  Clear All Memory
                </button>
              )}
            </div>
            {(profile.memory_notes?.length ?? 0) === 0 ? (
              <p className="text-xs text-slate-500">Paste an AI reply in Enhance &amp; Reply to grow your memory automatically.</p>
            ) : (
              <div className="space-y-1.5 max-h-52 overflow-auto">
                {profile.memory_notes.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2 rounded-lg border border-orange-100 terminal-box px-3 py-1.5 text-xs">
                    <span className="text-zinc-100 truncate">{m.text}</span>
                    <button
                      type="button"
                      onClick={() => setProfile({ ...profile, memory_notes: profile.memory_notes.filter((x) => x.id !== m.id) })}
                      aria-label="Remove memory item"
                      className="text-slate-500 hover:text-crimson cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>
      )}

      {/* Subtab 3: Multi-Step Goal Queue */}
      {subTab === "goals" && (
        <div className="space-y-4">
          <form onSubmit={createGoal} className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              required
              value={newGoalTitle}
              onChange={(e) => setNewGoalTitle(e.target.value)}
              placeholder="Big goal (e.g. Build & launch a SaaS landing page + Reels video)"
              className="flex-1 rounded-xl border border-slate-300 bg-[#FFF8F2] px-3.5 py-2.5 text-sm text-slate-900"
            />
            <button
              type="submit"
              disabled={goalBusy}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet hover:bg-violet-hover px-4 py-2.5 text-xs font-bold text-white cursor-pointer shrink-0"
            >
              {goalBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Generate Step Plan
            </button>
          </form>

          {goals.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-600">
              Enter any goal above to split it into ready-to-copy, context-enriched prompts you can run step by step.
            </div>
          ) : (
            <div className="grid gap-3">
              {goals.map((g) => (
                <article key={g.id} className="glass-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className={`text-[10px] font-mono uppercase font-bold ${g.status === "COMPLETED" ? "text-mint" : "text-[#C2410C]"}`}>
                        {g.status} · {g.steps.filter((s) => s.status === "done").length}/{g.steps.length} done
                      </span>
                      <h3 className="text-base font-bold text-slate-900">{g.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteGoal(g.id)}
                      aria-label={`Delete ${g.title}`}
                      className="text-crimson p-1 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-2">
                    {g.steps.map((step) => (
                      <div key={step.id} className="flex items-center justify-between gap-2 rounded-xl border border-orange-100 bg-[#FFF8F2] px-3 py-2">
                        <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            checked={step.status === "done"}
                            onChange={() => toggleGoalStep(g, step.id)}
                            className="accent-mint h-4 w-4 shrink-0"
                          />
                          <span className={`text-xs truncate ${step.status === "done" ? "line-through text-slate-500" : "text-slate-900 font-semibold"}`}>
                            {step.title}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => copy(step.prompt, `${g.id}-${step.id}`)}
                          className="inline-flex items-center gap-1 rounded-lg bg-violet/25 hover:bg-violet/45 px-2.5 py-1 text-[11px] font-semibold text-slate-900 shrink-0 cursor-pointer"
                        >
                          {copiedKey === `${g.id}-${step.id}` ? <Check className="w-3 h-3 text-mint" /> : <Copy className="w-3 h-3" />}
                          Copy Prompt
                        </button>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Subtab 4: History */}
      {subTab === "history" && (
        <div className="space-y-2.5">
          {history.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-600">
              No enhanced prompts saved yet.
            </div>
          ) : (
            history.map((item) => (
              <div key={item.id} className="glass-card rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-[11px] font-mono">
                    <span className="rounded bg-[#FFF2E8] border border-[#FFBA8C] px-2 py-0.5 text-[#C2410C] uppercase">{item.intent}</span>
                    <span className="text-mint uppercase">{item.target_platform}</span>
                    {item.pii_redacted_count > 0 && (
                      <span className="text-amber">{item.pii_redacted_count} PII scrubbed</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => copy(item.enhanced_prompt, item.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-900 cursor-pointer"
                  >
                    {copiedKey === item.id ? <Check className="w-3 h-3 text-mint" /> : <Copy className="w-3 h-3" />}
                    Copy Enhanced
                  </button>
                </div>
                <p className="text-xs text-slate-600 line-clamp-2">{item.raw_prompt}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
