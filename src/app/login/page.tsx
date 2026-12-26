"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { KillLatchLogo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup" | "magic" | "reset";
type OtpVerifyType = "email" | "signup";

function sanitizeSafeNext(raw: string | null): string {
  if (!raw || raw.length > 512) return "/dashboard";
  if (/[\r\n\t\0]/.test(raw)) return "/dashboard";
  if (!raw.startsWith("/") || /^\/[\\/]/.test(raw)) return "/dashboard";
  return raw;
}

function friendlyAuthError(raw: string): {
  text: string;
  hint?: "unconfirmed" | "invalid_creds" | "rate_limit" | "provider";
} {
  const lower = raw.toLowerCase();
  if (lower.includes("email not confirmed")) {
    return {
      text: "Your email address is not verified yet. Resend the verification email or enter your 6-digit code below.",
      hint: "unconfirmed",
    };
  }
  if (lower.includes("invalid login credentials")) {
    return {
      text: "Email or password did not match. If you joined via Magic Link or OTP, no password is set yet — use Set / Reset Password or Magic Link.",
      hint: "invalid_creds",
    };
  }
  if (
    lower.includes("rate limit") ||
    lower.includes("over_email_send_rate_limit") ||
    lower.includes("too many requests")
  ) {
    return {
      text: "Email rate limit reached. Try Google / GitHub OAuth, wait briefly, or configure free custom SMTP (Brevo / Resend) in Supabase Auth settings.",
      hint: "rate_limit",
    };
  }
  if (lower.includes("not authorized") || lower.includes("smtp")) {
    return {
      text: "The starter mailer only delivers reliably to project team emails. Configure free SMTP (Brevo / Resend) in Supabase Auth settings, or use Google / GitHub OAuth.",
      hint: "rate_limit",
    };
  }
  if (lower.includes("unsupported provider") || lower.includes("provider is not enabled")) {
    return {
      text: `${raw} — Enable this OAuth provider in Supabase Authentication → Providers, or sign in with Email / Magic Link / OTP below.`,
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
  const [errorState, setErrorState] = useState<{ text: string; hint?: string } | null>(
    searchParams.get("error") === "auth_callback_failed"
      ? {
          text: callbackDetail
            ? `Verification link issue: ${callbackDetail}. Request a fresh link or enter the 6-digit code below.`
            : "Sign-in link expired or was already used. Request a fresh link or use the 6-digit code below.",
          hint: "unconfirmed",
        }
      : null
  );
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const safeNext = sanitizeSafeNext(searchParams.get("next"));

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  async function preflight(
    action: "signin" | "signup" | "magic" | "otp" | "reset" | "resend",
    targetEmail: string
  ) {
    const guardRes = await fetch("/api/auth/guard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail.trim(), action, event: "preflight" }),
    });
    const guardJson = await guardRes.json().catch(() => ({}));
    if (!guardRes.ok || guardJson.allowed === false) {
      throw new Error(guardJson.message ?? "Blocked by KillLatch Auth Firewall.");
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
      setErrorState(
        friendlyAuthError(err instanceof Error ? err.message : `${provider} sign-in failed.`)
      );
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
        setSuccessMsg("Magic Link & 6-digit code sent. Check your inbox (and Spam/Promotions).");
      } else if (mode === "reset") {
        const resetRedirect = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/auth/reset-password")}`;
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: resetRedirect,
        });
        if (error) throw error;
        setResendCooldown(60);
        setSuccessMsg("Password recovery email sent. Open the link to set your new password.");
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
            "Account created. Confirm via email link or enter the 6-digit verification code below."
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
      setErrorState(
        friendlyAuthError(
          err instanceof Error ? err.message : "Authentication failed. Please try again."
        )
      );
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
      setErrorState(
        friendlyAuthError(
          err instanceof Error ? err.message : "Invalid or expired verification code."
        )
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    if (!email.trim()) {
      setErrorState({ text: "Enter your email address first, then click Resend." });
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
      setSuccessMsg("Verification email resent. Check Inbox, Spam, and Promotions.");
    } catch (err) {
      setErrorState(
        friendlyAuthError(
          err instanceof Error ? err.message : "Could not resend verification email."
        )
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <header className="border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto max-w-6xl safe-x h-14 flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2" aria-label="KillLatch home">
            <KillLatchLogo size={26} />
            <span className="font-semibold tracking-tight text-ink text-[15px]">KillLatch</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle px-2.5 py-1 text-[11px] font-mono text-mint">
              <span className="h-1.5 w-1.5 rounded-full bg-mint" />
              Operational
            </span>
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink hover:border-line-strong transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </Link>
          </div>
        </div>
      </header>

      <main className="relative flex-1 flex items-center justify-center safe-x py-12 overflow-hidden">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative w-full max-w-md glass-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2.5">
            <div className="inline-flex justify-center">
              <KillLatchLogo size={38} />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              {mode === "signup"
                ? "Create your free account"
                : mode === "magic"
                ? "Sign in with Magic Link"
                : mode === "reset"
                ? "Set or reset password"
                : "Sign in to KillLatch"}
            </h1>
            <p className="text-sm text-ink-muted">
              Protected by KillLatch Auth Firewall · Zero LLM keys stored.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleOAuth("google")}
              disabled={loading || oauthLoading !== null}
              className="min-h-10 inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-surface hover:border-line-strong px-3 text-xs font-medium text-ink transition disabled:opacity-60 cursor-pointer"
            >
              {oauthLoading === "google" && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Google
            </button>
            <button
              type="button"
              onClick={() => handleOAuth("github")}
              disabled={loading || oauthLoading !== null}
              className="min-h-10 inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-surface hover:border-line-strong px-3 text-xs font-medium text-ink transition disabled:opacity-60 cursor-pointer"
            >
              {oauthLoading === "github" && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              GitHub
            </button>
          </div>

          <div className="relative flex items-center gap-3 text-[11px] font-mono text-ink-subtle uppercase">
            <span className="h-px flex-1 bg-line" />
            <span>or email</span>
            <span className="h-px flex-1 bg-line" />
          </div>

          <div className="grid grid-cols-4 gap-1 rounded-lg border border-line bg-subtle p-1" role="tablist" aria-label="Authentication method">
            {(
              [
                { id: "signin", label: "Sign In" },
                { id: "signup", label: "Sign Up" },
                { id: "magic", label: "Magic" },
                { id: "reset", label: "Reset" },
              ] as const
            ).map((tab) => (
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
                className={`rounded-md py-1.5 text-xs font-medium transition cursor-pointer ${
                  mode === tab.id
                    ? "bg-surface text-ink border border-line"
                    : "text-ink-muted hover:text-ink border border-transparent"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {errorState && (
            <div
              role="alert"
              className="rounded-xl border border-crimson/35 bg-crimson/10 p-3.5 text-xs sm:text-sm text-crimson space-y-2.5"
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
                    className="inline-flex items-center gap-1.5 rounded-lg bg-surface border border-line px-2.5 py-1.5 text-xs font-medium text-ink hover:border-line-strong disabled:opacity-50 cursor-pointer"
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
                    className="inline-flex items-center gap-1.5 rounded-lg bg-surface border border-line px-2.5 py-1.5 text-xs font-medium text-brand hover:border-brand/50 cursor-pointer"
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
                    className="rounded-lg bg-surface border border-line px-2.5 py-1.5 text-xs font-medium text-brand cursor-pointer"
                  >
                    Use Magic Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("reset")}
                    className="rounded-lg bg-surface border border-line px-2.5 py-1.5 text-xs font-medium text-ink cursor-pointer"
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
              className="flex items-start gap-2.5 rounded-xl border border-mint/30 bg-mint/10 p-3.5 text-xs sm:text-sm text-mint"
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
                  placeholder="you@domain.com"
                  className="w-full rounded-lg border border-line bg-surface pl-9 pr-3 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
                />
              </div>
            </div>

            {(mode === "signin" || mode === "signup") && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="block text-xs font-medium text-ink-muted">
                    Password
                  </label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => setMode("reset")}
                      className="text-xs font-medium text-brand hover:underline cursor-pointer"
                    >
                      Forgot / no password?
                    </button>
                  )}
                </div>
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
                    className="w-full rounded-lg border border-line bg-surface pl-9 pr-3 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || oauthLoading !== null}
              className="w-full min-h-10 inline-flex items-center justify-center gap-2 rounded-lg btn-orange disabled:opacity-60 px-4 py-2.5 text-sm font-medium cursor-pointer"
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
                ? "Send Password Reset Link"
                : "Sign In"}
            </button>
          </form>

          {showOtpBox && (
            <form onSubmit={handleVerifyOtp} className="rounded-xl border border-line bg-subtle p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-ink">
                  <KeyRound className="w-4 h-4 text-brand" />
                  <span>Enter 6-digit email code</span>
                </div>
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={loading || resendCooldown > 0}
                  className="text-[11px] font-mono text-brand hover:underline disabled:opacity-50 cursor-pointer"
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
                  className="flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-center font-mono text-sm tracking-[0.3em] text-ink focus:border-brand focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-lg border border-line bg-surface hover:border-brand/50 px-3 py-2 text-xs font-medium text-ink cursor-pointer disabled:opacity-50"
                >
                  Verify
                </button>
              </div>
            </form>
          )}

          <div className="pt-4 border-t border-line flex items-center justify-center gap-2 text-[11px] font-mono text-ink-subtle">
            <ShieldCheck className="w-3.5 h-3.5 text-brand" />
            <span>KillLatch Auth Firewall · RLS Isolated</span>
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
          <Loader2 className="w-6 h-6 animate-spin text-brand" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
