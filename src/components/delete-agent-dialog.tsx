"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import type { AgentWithSpend } from "@/lib/types";

export function DeleteAgentDialog({
  agent,
  onClose,
  onDeleted,
}: {
  agent: AgentWithSpend | null;
  onClose: () => void;
  onDeleted: (agentId: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (agent) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [agent]);

  async function confirmDelete() {
    if (!agent) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/agents/${agent.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Delete failed.");
      onDeleted(agent.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not delete agent.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-agent-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => onClose()}
    >
      <div className="glass-card-crimson rounded-3xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-crimson/20 border border-crimson/50 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-crimson" aria-hidden="true" />
          </div>
          <div>
            <h1 id="delete-agent-title" className="text-lg font-bold text-white">
              Delete {agent?.name ?? "agent"}?
            </h1>
            <p className="text-sm text-[#ffd4dc] mt-1">
              Its <code className="font-mono text-xs">x-agentgate-id</code> stops working immediately and its logs, spend records, and pending approvals are permanently removed.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="rounded-xl border border-crimson/60 bg-black/30 p-3 text-xs text-white">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 px-4 py-2.5 text-sm font-semibold text-white transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={confirmDelete}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-crimson hover:bg-[#ff5270] disabled:opacity-60 px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_24px_rgba(255,59,92,0.45)] transition cursor-pointer"
          >
            {deleting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            Delete Permanently
          </button>
        </div>
      </div>
    </dialog>
  );
}
