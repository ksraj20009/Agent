import { Suspense } from "react";
import Link from "next/link";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { ShieldCheck, OctagonAlert, EyeOff, KeyRound, ShieldAlert, DatabaseZap, ArrowLeft, Loader2 } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { TrustBadgeCopy } from "@/components/trust-badge-copy";

import { SITE_NAME, SITE_URL } from "@/lib/site";

const LEGACY_AGENT_KEY_RE = /^ag_live_[0-9a-f]{32}$/i;
const PUBLIC_SLUG_RE = /^[a-z0-9][a-z0-9_-]{7,63}$/i;

async function TrustContent({ params }: { params: Promise<{ agent_id: string }> }) {
  const { agent_id: agentId } = await params;
  const origin = SITE_URL;

  const isLegacyKey = LEGACY_AGENT_KEY_RE.test(agentId);
  const allowLegacy = process.env.ALLOW_LEGACY_PUBLIC_AGENT_KEY_SLUGS === "true";
  const isSafePublicSlug = !isLegacyKey && PUBLIC_SLUG_RE.test(agentId);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let data: {
    found?: boolean;
    agent_name?: string;
    provider?: string;
    model?: string;
    status?: string;
    description?: string;
    shields?: {
      pii_redaction?: boolean;
      prompt_injection_guard?: boolean;
      secret_blocker?: boolean;
      deny_by_default?: boolean;
      response_cache?: boolean;
      kill_switch_armed?: boolean;
      loop_cap_rpm?: number;
      daily_cap_usd?: number;
    };
    total_requests?: number;
    total_blocked?: number;
    total_cached?: number;
    est_saved_usd?: number;
    created_at?: string;
  } | null = null;

  if (url && key && (isSafePublicSlug || (isLegacyKey && allowLegacy))) {
    const sb = createSupabaseClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
    const rpcArgs = isLegacyKey ? { p_agent_key: agentId } : { p_slug: agentId };
    const res = await sb.rpc("get_public_trust_page", rpcArgs);
    if (!res.error && res.data) data = res.data;
  }

  if (!data || !data.found) {
    return (
      <div className="glass-card rounded-3xl p-10 text-center space-y-4">
        <OctagonAlert className="w-10 h-10 text-amber mx-auto" />
        <h1 className="text-2xl font-black text-ink">
          {isLegacyKey && !allowLegacy
            ? "Secret Agent Keys Disabled on Public Trust Pages"
            : "Trust Page Private or Not Found"}
        </h1>
        <p className="text-sm text-ink-muted max-w-md mx-auto">
          {isLegacyKey && !allowLegacy
            ? "For security, raw ag_live_ credentials are no longer accepted in public /trust URLs. Use your agent's non-secret public_slug after applying migration 20261225000001_public_trust_slug.sql."
            : `This ${SITE_NAME} verification page is either private or does not exist. Owners can enable "Public /trust Page" in Agent Studio.`}
        </p>
        <Link href="/" className="inline-flex items-center gap-2 rounded-xl btn-orange px-5 py-2.5 text-xs font-bold">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to {SITE_NAME}
        </Link>
      </div>
    );
  }

  const isFrozen = data.status === "FROZEN";
  const shields = [
    { icon: ShieldAlert, label: "Prompt Injection Shield", on: Boolean(data.shields?.prompt_injection_guard) },
    { icon: KeyRound, label: "Secret Leak Blocker", on: Boolean(data.shields?.secret_blocker) },
    { icon: EyeOff, label: "Inline PII Redactor", on: Boolean(data.shields?.pii_redaction) },
    { icon: DatabaseZap, label: "Exact Response Cache", on: Boolean(data.shields?.response_cache) },
    { icon: OctagonAlert, label: "Kill Switch Armed", on: Boolean(data.shields?.kill_switch_armed ?? true) },
    { icon: ShieldCheck, label: "Deny-by-Default Tools", on: Boolean(data.shields?.deny_by_default) },
  ];

  return (
    <div className="space-y-6">
      <div className={`rounded-3xl p-6 sm:p-8 space-y-4 ${isFrozen ? "glass-card-crimson" : "glass-card-orange"}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-mono font-bold uppercase ${isFrozen ? "bg-crimson/20 border-crimson/50 text-crimson" : "bg-mint/15 border-mint/45 text-mint"}`}>
            {isFrozen ? <OctagonAlert className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            {isFrozen ? "Kill Switch Active" : `Protected by ${SITE_NAME}`}
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/badge/${agentId}`} alt={`Protected badge for ${data.agent_name}`} height={24} />
        </div>

        <h1 className="text-3xl sm:text-4xl font-black text-ink">{data.agent_name}</h1>
        <p className="text-sm text-ink-muted max-w-2xl">
          {data.description || `AI agent guarded in real time by ${SITE_NAME}'s zero-key-storage runtime firewall (${data.provider ?? "LLM"}).`}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {[
            { label: "Requests Protected", val: Number(data.total_requests ?? 0).toLocaleString(), cls: "text-ink" },
            { label: "Threats Blocked", val: Number(data.total_blocked ?? 0).toLocaleString(), cls: "text-brand" },
            { label: "Cache Hits", val: Number(data.total_cached ?? 0).toLocaleString(), cls: "text-mint" },
            { label: "Est. Saved USD", val: `$${Number(data.est_saved_usd ?? 0).toFixed(2)}`, cls: "text-mint" },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-line bg-canvas/70 p-3.5">
              <div className="text-[10px] font-mono uppercase text-ink-subtle">{s.label}</div>
              <div className={`text-xl font-black font-mono mt-0.5 tabular ${s.cls}`}>{s.val}</div>
            </div>
          ))}
        </div>
      </div>

      <section className="glass-card rounded-3xl p-6 space-y-4">
        <h2 className="text-lg font-black text-ink">Active Runtime Shields</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {shields.map((s) => (
            <div key={s.label} className={`rounded-2xl border p-3.5 flex items-center gap-3 text-xs ${s.on ? "border-mint/40 bg-mint/12 text-ink" : "border-line bg-subtle text-ink-subtle"}`}>
              <s.icon className={`w-4 h-4 shrink-0 ${s.on ? "text-mint" : "text-ink-subtle"}`} />
              <div className="font-bold">{s.label}</div>
              <span className="ml-auto font-mono text-[10px] font-bold">{s.on ? "ON" : "OFF"}</span>
            </div>
          ))}
        </div>
        <div className="text-xs font-mono text-ink-subtle pt-1">
          Limits: {data.shields?.loop_cap_rpm ?? 30} RPM · ${Number(data.shields?.daily_cap_usd ?? 5).toFixed(2)}/day cap · Zero API keys stored
        </div>
      </section>

      <section className="glass-card rounded-3xl p-6 space-y-4">
        <h2 className="text-lg font-black text-ink">Embed Verified Badge</h2>
        <TrustBadgeCopy agentKey={agentId} origin={origin} />
      </section>
    </div>
  );
}

export default function TrustAgentPage(props: { params: Promise<{ agent_id: string }> }) {
  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <SiteHeader />
      <main className="flex-1 mx-auto max-w-4xl w-full safe-x py-10">
        <Suspense fallback={<div className="glass-card rounded-3xl p-10 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand" /></div>}>
          <TrustContent params={props.params} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
