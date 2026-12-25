"use client";

import { useState, useCallback } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { RequestLog } from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { LedgerTable } from "@/components/ledger-table";

export function LedgerPageClient({
  userEmail,
  initialMasterKill,
  initialLogs,
  pendingCount,
}: {
  userEmail: string;
  initialMasterKill: boolean;
  initialLogs: RequestLog[];
  pendingCount: number;
}) {
  const [logs, setLogs] = useState(initialLogs);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<{ kind: "mint" | "crimson"; msg: string } | null>(null);

  function notify(kind: "mint" | "crimson", msg: string) {
    setToast({ kind, msg });
    setTimeout(() => setToast(null), 2800);
  }

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const sb = createClient();
      const { data } = await sb.from("request_logs").select("*").order("created_at", { ascending: false }).limit(250);
      if (data) setLogs(data as RequestLog[]);
    } finally {
      setRefreshing(false);
    }
  }, []);

  return (
    <AppShell
      userEmail={userEmail}
      masterKillActive={initialMasterKill}
      pendingCount={pendingCount}
      title="Live Action Ledger"
      subtitle="Filterable telemetry, CACHED hits, 1-Click Turn Into Rule & downloadable Share Catch PNG scorecards"
    >
      <div className="space-y-4">
        {toast && (
          <div className={`rounded-xl border px-4 py-2.5 text-xs font-mono flex items-center gap-2 ${toast.kind === "mint" ? "border-mint/40 bg-mint/12 text-mint" : "border-crimson/45 bg-crimson/12 text-crimson"}`}>
            {toast.kind === "mint" ? <CheckCircle2 className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
            {toast.msg}
          </div>
        )}
        <LedgerTable logs={logs} refreshing={refreshing} onRefresh={refresh} onNotify={notify} />
      </div>
    </AppShell>
  );
}
