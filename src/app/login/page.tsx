"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AgentWallLogo } from "@/components/logo";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup" | "magic" | "reset";
type OtpVerifyType = "email" | "signup";

function friendlyAuthError(raw: string): { text: string; hint?: "unconfirmed" | "invalid_creds" | "rate_limit" | "provider" } {
  const lower = raw.toLowerCase();
  if (lower.includes("email not confirmed")) {
    return {
      text: "Your email address isn't verified yet. Tap Resend Verification Email below or enter your 6-digit code.",
      hint: "unconfirmed",
    };
  }
  if (lower.includes("invalid login credentials")) {
    return {
      text: "Email or password didn't match. If you previously signed in with a Magic Link or OTP, no password is set yet — tap Set / Reset Password or use Magic Link.",
      hint: "invalid_creds",
    };
  }
  if (lower.includes("rate limit") || lower.includes("over_email_send_rate_limit") || lower.includes("too many requests")) {
    return {
      text: "Email rate limit hit. The built-in starter mailer allows only 2 emails/hour project-wide. Use Google / GitHub OAuth, wait a bit, or connect free custom SMTP (Brevo / Resend / Gmail App Password) in Supabase Auth settings.",
      hint: "rate_limit",
    };
  }
  if (lower.includes("not authorized") || lower.includes("smtp")) {
    return {
      text: "The starter mailer only delivers reliably to project team emails. Connect a free custom SMTP provider (Brevo 300/day, Resend 100/day, or Gmail App Password) in Supabase → Authentication → SMTP, or sign in with Google/GitHub.",
      hint: "rate_limit",
    };
  }
  if (lower.includes("unsupported provider") || lower.includes("provider is not enabled")) {
    return {
      text: `${raw} — Enable this OAuth provider in Supabase Dashboard → Authentication → Providers (free), or sign in with Email / Magic Link / OTP below.`,
      hint: "provider",
    };
  }
  return { text: raw };
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramMode = searchParams.get("mode");
  const initialMode: AuthMode =
    paramMode === "signup" || paramMode === "magic" || paramMode === "reset" || paramMode === "signin"
      ? paramMode
      : "signin";

  const callbackDetail = searchParams.get("detail");
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [showOtpBox, setShowOtpBox] = useState(false);
  const [otpType, setOtpType] = useState<OtpVerifyType>("email");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "github" | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [showTroubleshoot, setShowTroubleshoot] = useState(false);
  const [errorState, setErrorState] = useState<{ text: string; hint?: string } | null>(
    searchParams.get("error") === "auth_callback_failed"
      ? {
          text: callbackDetail
            ? `Verification link issue: ${callbackDetail}. Request a fresh link or enter the 6-digit code below.`
            : "Sign-in link expired or was already used (email scanners sometimes pre-click links). Request a fresh link or use the 6-digit code below.",
          hint: "unconfirmed",
        }
      : null
  );
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const nextPath = searchParams.get("next") ?? "/dashboard";
  const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/dashboard";

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  async function preflight(action: "signin" | "signup" | "magic" | "otp" | "reset" | "resend", targetEmail: string) {
    const guardRes = await fetch("/api/auth/guard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail.trim(), action, event: "preflight" }),
    });
    const guardJson = await guardRes.json().catch(() => ({}));
    if (!guardRes.ok || guardJson.allowed === false) {
      throw new Error(guardJson.message ?? "Blocked by AgentWall Auth Firewall.");
    }
  }

  function recordLoginSuccess(action: "signin" | "signup" | "magic" | "otp") {
    void fetch("/api/auth/guard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), action, event: "login_success" }),
    });
  }

  async function handleOAuth(provider: "google" | "github") {
    setErrorState(null);
    setSuccessMsg(null);
    setOauthLoading(provider);
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo },
      });
      if (error) throw error;
    } catch (err) {
      setErrorState(friendlyAuthError(err instanceof Error ? err.message : `${provider} sign-in failed.`));
      setOauthLoading(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorState(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const cleanEmail = email.trim();
      await preflight(mode, cleanEmail);
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

      if (mode === "magic") {
        const { error } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        setOtpType("email");
        setShowOtpBox(true);
        setResendCooldown(60);
        setSuccessMsg("Magic Link & 6-digit code requested! Check your inbox (and Spam/Promotions).");
      } else if (mode === "reset") {
        const resetRedirect = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/auth/reset-password")}`;
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: resetRedirect,
        });
        if (error) throw error;
        setResendCooldown(60);
        setSuccessMsg("Password setup/recovery email sent! Open the link to choose your new password.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        if (data.session) {
          recordLoginSuccess("signup");
          router.push(safeNext);
          router.refresh();
        } else {
          setOtpType("signup");
          setShowOtpBox(true);
          setResendCooldown(60);
          setSuccessMsg(
            "Account created! Check your email to confirm (or paste the 6-digit verification code below). Already registered via Magic Link? Switch to Sign In → Magic Link or Set Password."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        recordLoginSuccess("signin");
        router.push(safeNext);
        router.refresh();
      }
    } catch (err) {
      setErrorState(friendlyAuthError(err instanceof Error ? err.message : "Authentication failed. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setErrorState(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const cleanEmail = email.trim();
      const token = otpCode.replace(/\s+/g, "");
      if (!cleanEmail || token.length < 6) {
        throw new Error("Enter your email and the 6-digit code from your inbox.");
      }
      await preflight("otp", cleanEmail);
      const supabase = createClient();
      const { error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token,
        type: otpType,
      });
      if (error) throw error;
      recordLoginSuccess("otp");
      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setErrorState(friendlyAuthError(err instanceof Error ? err.message : "Invalid or expired verification code."));
    } finally {
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    if (!email.trim()) {
      setErrorState({ text: "Enter your email address first, then tap Resend." });
      return;
    }
    setErrorState(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      await preflight("resend", email.trim());
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: redirectTo },
      });
      if (error) throw error;
      setOtpType("signup");
      setShowOtpBox(true);
      setResendCooldown(60);
      setSuccessMsg("Verification email resent! Check Inbox, Spam, and Promotions tabs.");
    } catch (err) {
      setErrorState(friendlyAuthError(err instanceof Error ? err.message : "Could not resend verification email."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col cyber-grid bg-canvas text-ink">
      <header className="border-b border-line bg-surface/90 backdrop-blur-xl safe-top">
        <div className="mx-auto max-w-5xl safe-x pb-3 flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <AgentWallLogo size={32} />
            <span className="font-black tracking-tight text-ink text-lg">
              Agent<span className="text-brand">Wall</span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/tools"
              className="inline-flex items-center rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-brand/45 whitespace-nowrap"
            >
              Free Tools
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-mint/30 bg-mint/12 px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider text-mint whitespace-nowrap">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Auth Firewall On
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center safe-x py-8 sm:py-10 safe-bottom">
        <div className="w-full max-w-md glass-card-strong rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <div className="inline-flex justify-center">
              <AgentWallLogo size={52} />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-ink">
              {mode === "signup"
                ? "Create your AgentWall"
                : mode === "magic"
                ? "Magic Link or 6-Digit Code"
                : mode === "reset"
                ? "Set or Reset Password"
                : "Sign in to AgentWall"}
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted">
              Instant OAuth, Password, Magic Link, or Email OTP · Zero LLM keys stored.
            </p>
          </div>

          {/* One-tap OAuth Buttons (skip email verification delays!) */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleOAuth("google")}
              disabled={oauthLoading !== null || loading}
              className="min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface hover:border-brand/60 px-3 py-2.5 text-xs sm:text-sm font-bold text-ink transition cursor-pointer disabled:opacity-60"
            >
              {oauthLoading === "google" ? (
                <Loader2 className="w-4 h-4 animate-spin text-brand" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
              )}
              <span>Google</span>
            </button>
            <button
              type="button"
              onClick={() => handleOAuth("github")}
              disabled={oauthLoading !== null || loading}
              className="min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface hover:border-brand/60 px-3 py-2.5 text-xs sm:text-sm font-bold text-ink transition cursor-pointer disabled:opacity-60"
            >
              {oauthLoading === "github" ? (
                <Loader2 className="w-4 h-4 animate-spin text-brand" />
              ) : (
                <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                </svg>
              )}
              <span>GitHub</span>
            </button>
          </div>

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-line" />
            <span className="shrink-0 mx-3 text-[10px] font-mono uppercase tracking-widest text-ink-subtle">
              or continue with email
            </span>
            <div className="flex-grow border-t border-line" />
          </div>

          <div
            role="tablist"
            aria-label="Email authentication method"
            className="grid grid-cols-4 rounded-xl bg-brand/12 p-1 border border-brand/30 gap-0.5"
          >
            {[
              { id: "signin" as const, label: "Sign In" },
              { id: "signup" as const, label: "Sign Up" },
              { id: "magic" as const, label: "Link/OTP" },
              { id: "reset" as const, label: "Reset PW" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mode === tab.id}
                onClick={() => {
                  setMode(tab.id);
                  setErrorState(null);
                  setSuccessMsg(null);
                }}
                className={`min-h-9 rounded-lg px-1.5 py-1.5 text-[11px] sm:text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  mode === tab.id ? "btn-orange" : "text-ink-muted hover:text-brand"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {errorState && (
            <div
              role="alert"
              className="rounded-xl border border-crimson/35 bg-crimson/12 p-3.5 text-xs sm:text-sm text-crimson space-y-2.5"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorState.text}</span>
              </div>
              {errorState.hint === "unconfirmed" && (
                <div className="flex flex-wrap gap-2 pl-6">
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={loading || resendCooldown > 0}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-surface border border-line px-2.5 py-1.5 text-xs font-bold text-ink hover:border-brand/60 disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {resendCooldown > 0 ? `Wait ${resendCooldown}s` : "Resend Email"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpType("signup");
                      setShowOtpBox(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-surface border border-line px-2.5 py-1.5 text-xs font-bold text-brand hover:border-brand/60 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    Enter 6-Digit Code
                  </button>
                </div>
              )}
              {errorState.hint === "invalid_creds" && (
                <div className="flex flex-wrap gap-2 pl-6">
                  <button
                    type="button"
                    onClick={() => setMode("magic")}
                    className="rounded-lg bg-surface border border-line px-2.5 py-1.5 text-xs font-bold text-brand cursor-pointer"
                  >
                    Use Magic Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("reset")}
                    className="rounded-lg bg-surface border border-line px-2.5 py-1.5 text-xs font-bold text-ink cursor-pointer"
                  >
                    Set / Reset Password
                  </button>
                </div>
              )}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-mint/30 bg-mint/12 p-3.5 text-xs sm:text-sm text-mint"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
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
                  className="w-full rounded-xl border border-line bg-surface pl-10 pr-4 py-3 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </div>
            </div>

            {(mode === "signin" || mode === "signup") && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
                    Password
                  </label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => setMode("reset")}
                      className="text-[11px] font-semibold text-brand hover:underline cursor-pointer"
                    >
                      Forgot / no password?
                    </button>
                  )}
                </div>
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
                    className="w-full rounded-xl border border-line bg-surface pl-10 pr-4 py-3 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || oauthLoading !== null}
              className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl btn-orange disabled:opacity-60 px-5 py-3 text-sm font-bold cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : mode === "magic" ? (
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              )}
              {mode === "signup"
                ? "Create Free Account"
                : mode === "magic"
                ? "Send Magic Link & OTP Code"
                : mode === "reset"
                ? "Send Set / Reset Password Link"
                : "Sign In"}
            </button>
          </form>

          {/* Inline 6-digit OTP verification panel */}
          {showOtpBox && (
            <form onSubmit={handleVerifyOtp} className="rounded-2xl border border-brand/35 bg-brand/8 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-ink">
                  <KeyRound className="w-4 h-4 text-brand" />
                  <span>Enter 6-digit email code</span>
                </div>
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={loading || resendCooldown > 0}
                  className="text-[11px] font-mono font-bold text-brand hover:underline disabled:opacity-50 cursor-pointer"
                >
                  {resendCooldown > 0 ? `Resend (${resendCooldown}s)` : "Resend"}
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ""))}
                  placeholder="123456"
                  className="flex-1 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-center font-mono text-base tracking-[0.35em] text-ink focus:border-brand focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || otpCode.length < 6}
                  className="min-h-11 rounded-xl btn-orange px-4 text-xs font-bold disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  Verify
                </button>
              </div>
            </form>
          )}

          {/* Self-serve email delivery troubleshooter */}
          <div className="rounded-2xl border border-line bg-subtle/60 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTroubleshoot((s) => !s)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-[11px] font-semibold text-ink-muted hover:text-ink cursor-pointer"
            >
              <span>Verification email not arriving?</span>
              {showTroubleshoot ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            {showTroubleshoot && (
              <ul className="px-3.5 pb-3 space-y-1.5 text-[11px] text-ink-muted leading-relaxed border-t border-line pt-2.5">
                <li>1. Check <strong>Spam</strong> and <strong>Promotions</strong> for <code className="font-mono text-ink">noreply@mail.app.supabase.io</code>.</li>
                <li>2. Free starter mailer allows <strong>2 emails/hour total</strong> &amp; best delivers to project team emails.</li>
                <li>3. Created via Magic Link? No password exists yet — tap <strong>Reset PW</strong> to add one.</li>
                <li>4. Permanent fix: add free custom SMTP (<strong>Brevo</strong> 300/day, <strong>Resend</strong> 100/day, or Gmail App Password) and enable <strong>Google / GitHub OAuth</strong> in Supabase Auth settings.</li>
              </ul>
            )}
          </div>

          <div className="pt-2 border-t border-line flex items-center justify-center gap-2 text-[11px] font-mono text-ink-subtle">
            <ShieldCheck className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
            <span>AgentWall Auth Firewall · Zero LLM keys stored</span>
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
          <Loader2 className="w-6 h-6 text-brand animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
