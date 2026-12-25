"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Lock, ShieldCheck } from "lucide-react";
import { AgentWallLogo } from "@/components/logo";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (password.length < 8) {
      setErrorMsg("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccessMsg("Password saved! Redirecting to AgentWall Command Center...");
      setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 900);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `${err.message} — Request a fresh recovery link from Sign In if this link expired.`
          : "Could not update password."
      );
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
          <Link
            href="/login"
            className="rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted hover:border-brand/50"
          >
            Back to Sign In
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center safe-x py-10 safe-bottom">
        <div className="w-full max-w-md glass-card-strong rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <div className="inline-flex justify-center">
              <AgentWallLogo size={48} />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-ink">Set Your Password</h1>
            <p className="text-sm text-ink-muted">
              Add or reset a password for your AgentWall account (great if you first joined via Magic Link or OTP).
            </p>
          </div>

          {errorMsg && (
            <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-crimson/35 bg-crimson/12 p-3.5 text-sm text-crimson">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div role="status" className="flex items-start gap-2.5 rounded-xl border border-mint/30 bg-mint/12 p-3.5 text-sm text-mint">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="new-pw" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="new-pw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-xl border border-line bg-surface pl-10 pr-4 py-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="confirm-pw" className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="confirm-pw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full rounded-xl border border-line bg-surface pl-10 pr-4 py-3 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl btn-orange disabled:opacity-60 px-5 py-3 text-sm font-bold cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Save New Password
            </button>
          </form>

          <div className="pt-2 border-t border-line flex items-center justify-center gap-2 text-[11px] font-mono text-ink-subtle">
            <ShieldCheck className="w-3.5 h-3.5 text-brand" />
            <span>Protected by AgentWall Auth Firewall</span>
          </div>
        </div>
      </main>
    </div>
  );
}
