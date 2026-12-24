"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { AgentGateLogo } from "@/components/logo";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup" | "magic";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramMode = searchParams.get("mode");
  const initialMode: AuthMode =
    paramMode === "signup" || paramMode === "magic" || paramMode === "signin"
      ? paramMode
      : "signin";

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    searchParams.get("error") === "auth_callback_failed"
      ? "Sign-in link expired or was already used. Request a fresh link below."
      : null
  );
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const nextPath = searchParams.get("next") ?? "/dashboard";
  const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/dashboard";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const supabase = createClient();

      if (mode === "magic") {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        setSuccessMsg("Magic sign-in link sent! Check your inbox and tap the link to enter AgentWall.");
      } else if (mode === "signup") {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        if (data.session) {
          router.push(safeNext);
          router.refresh();
        } else {
          setSuccessMsg(
            "Account created! Check your email to confirm your address, then sign in."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        router.push(safeNext);
        router.refresh();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col cyber-grid">
      <header className="border-b border-white/10 bg-[#0A0F2C]/80 backdrop-blur-xl safe-top">
        <div className="mx-auto max-w-5xl safe-x pb-3 flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <AgentGateLogo size={32} />
            <span className="font-bold tracking-tight text-white text-lg">
              Agent<span className="text-mint">Wall</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/guide"
              className="inline-flex items-center rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-ink hover:text-white whitespace-nowrap"
            >
              Guide &amp; Demo
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-mint/30 bg-mint/10 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-mint whitespace-nowrap">
              <span className="h-1.5 w-1.5 rounded-full bg-mint" />
              ToS-Safe
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center safe-x py-10 safe-bottom">
        <div className="w-full max-w-md glass-card-strong rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex justify-center">
              <AgentGateLogo size={48} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {mode === "signup"
                ? "Create your AgentWall"
                : mode === "magic"
                ? "Sign in with Magic Link"
                : "Sign in to AgentWall"}
            </h1>
            <p className="text-sm text-ink-muted">
              Free Supabase Auth · Context Vault, CodeWall &amp; Runtime Firewall with RLS.
            </p>
          </div>

          {/* Mode Tabs */}
          <div
            role="tablist"
            aria-label="Authentication method"
            className="grid grid-cols-3 rounded-xl bg-[#080C24] p-1 border border-white/10"
          >
            {[
              { id: "signin" as const, label: "Sign In" },
              { id: "signup" as const, label: "Sign Up" },
              { id: "magic" as const, label: "Magic Link" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mode === tab.id}
                onClick={() => {
                  setMode(tab.id);
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`rounded-lg px-2 py-2 text-xs sm:text-sm font-semibold transition ${
                  mode === tab.id
                    ? "bg-violet text-white shadow-[0_0_16px_rgba(123,47,255,0.45)]"
                    : "text-ink-muted hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-crimson/50 bg-crimson/10 p-3.5 text-sm text-[#ffc2cd]"
            >
              <AlertCircle className="w-4 h-4 text-crimson shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-mint/45 bg-mint/10 p-3.5 text-sm text-[#ccffef]"
            >
              <CheckCircle2 className="w-4 h-4 text-mint shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="founder@company.com"
                  className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 pl-10 pr-4 py-3 text-sm text-white placeholder:text-ink-subtle focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
                />
              </div>
            </div>

            {mode !== "magic" && (
              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "signup" ? "Minimum 6 characters" : "••••••••"}
                    className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 pl-10 pr-4 py-3 text-sm text-white placeholder:text-ink-subtle focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-violet hover:bg-violet-hover disabled:opacity-60 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(123,47,255,0.45)] transition cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : mode === "magic" ? (
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              )}
              {mode === "signup"
                ? "Create Account"
                : mode === "magic"
                ? "Send Magic Link"
                : "Sign In"}
            </button>
          </form>

          <div className="pt-2 border-t border-white/10 flex items-center justify-center gap-2 text-[11px] font-mono text-ink-subtle">
            <ShieldCheck className="w-3.5 h-3.5 text-mint" aria-hidden="true" />
            <span>Zero LLM keys stored · Encrypted session cookies</span>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-canvas">
          <Loader2 className="w-6 h-6 text-violet animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
