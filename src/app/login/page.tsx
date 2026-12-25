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
import { ThemeToggle } from "@/components/theme-toggle";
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
      const guardRes = await fetch("/api/auth/guard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), action: mode, event: "preflight" }),
      });
      const guardJson = await guardRes.json().catch(() => ({}));
      if (!guardRes.ok || guardJson.allowed === false) {
        throw new Error(guardJson.message ?? "Blocked by KillLatch Auth Firewall.");
      }

      const supabase = createClient();

      if (mode === "magic") {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        setSuccessMsg("Magic link sent. Check your inbox to sign in.");
      } else if (mode === "signup") {
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        if (data.session) {
          void fetch("/api/auth/guard", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email.trim(), action: "signup", event: "login_success" }),
          });
          router.push(safeNext);
          router.refresh();
        } else {
          setSuccessMsg("Account created. Check your email to confirm your address.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        void fetch("/api/auth/guard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), action: "signin", event: "login_success" }),
        });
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
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <header className="border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto max-w-5xl safe-x h-14 flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2 rounded-lg">
            <AgentGateLogo size={26} />
            <span className="font-semibold tracking-tight text-ink text-[15px]">
              KillLatch
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link
              href="/docs"
              className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-ink-muted hover:text-ink transition"
            >
              Docs
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] text-ink-muted whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-mint" aria-hidden="true" />
              Operational
            </span>
          </div>
        </div>
      </header>

      <main className="relative flex-1 flex items-center justify-center safe-x py-12 safe-bottom overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hero-grid opacity-70" />
        <div className="relative w-full max-w-sm rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-[var(--ag-elevated-shadow)] space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex justify-center">
              <AgentGateLogo size={38} />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-ink">
              {mode === "signup"
                ? "Create your account"
                : mode === "magic"
                ? "Sign in with a magic link"
                : "Sign in to KillLatch"}
            </h1>
            <p className="text-xs text-ink-muted">
              Protected by Auth Firewall · Zero LLM keys stored
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Authentication method"
            className="grid grid-cols-3 rounded-lg bg-subtle p-1 border border-line"
          >
            {[
              { id: "signin" as const, label: "Sign in" },
              { id: "signup" as const, label: "Sign up" },
              { id: "magic" as const, label: "Magic link" },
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
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition cursor-pointer min-h-[32px] ${
                  mode === tab.id
                    ? "bg-surface text-ink border border-line shadow-xs"
                    : "text-ink-muted hover:text-ink border border-transparent"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-crimson/35 bg-crimson/10 p-3 text-xs text-crimson"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-mint/35 bg-mint/10 p-3 text-xs text-mint"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-medium text-ink-muted">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-line bg-canvas pl-9 pr-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none transition"
                />
              </div>
            </div>

            {mode !== "magic" && (
              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-xs font-medium text-ink-muted">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "signup" ? "Minimum 6 characters" : "••••••••"}
                    className="w-full rounded-lg border border-line bg-canvas pl-9 pr-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none transition"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg btn-orange disabled:opacity-60 px-4 py-2.5 text-sm font-medium cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : mode === "magic" ? (
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              )}
              {mode === "signup"
                ? "Create account"
                : mode === "magic"
                ? "Send magic link"
                : "Sign in"}
            </button>
          </form>

          <div className="pt-4 border-t border-line flex items-center justify-center gap-1.5 text-[11px] text-ink-subtle">
            <ShieldCheck className="w-3.5 h-3.5 text-mint" aria-hidden="true" />
            <span>Encrypted cookies · Rate-limited auth</span>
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
          <Loader2 className="w-5 h-5 text-brand animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
