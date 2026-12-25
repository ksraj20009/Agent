import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { RequestLog } from "@/lib/types";
import { LedgerPageClient } from "@/components/ledger-page-client";

async function LedgerLoader() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [settingsRes, logsRes, pendingRes] = await Promise.all([
    supabase.from("workspace_settings").select("master_kill_switch").eq("user_id", user.id).maybeSingle(),
    supabase.from("request_logs").select("*").order("created_at", { ascending: false }).limit(250),
    supabase.from("pending_approvals").select("id", { count: "exact", head: true }).eq("status", "PENDING"),
  ]);

  return (
    <LedgerPageClient
      userEmail={user.email ?? "operator@agentgate"}
      initialMasterKill={Boolean(settingsRes.data?.master_kill_switch)}
      initialLogs={(logsRes.data ?? []) as RequestLog[]}
      pendingCount={pendingRes.count ?? 0}
    />
  );
}

export default function LedgerPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh flex items-center justify-center bg-canvas"><Loader2 className="w-7 h-7 animate-spin text-brand" /></div>}>
      <LedgerLoader />
    </Suspense>
  );
}
