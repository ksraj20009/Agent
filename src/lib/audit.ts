import type { SupabaseClient } from "@supabase/supabase-js";

export async function logAuditEvent(
  supabase: SupabaseClient,
  params: {
    userId: string;
    action: string;
    targetType: string;
    targetId?: string | null;
    targetName?: string | null;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  try {
    await supabase.from("audit_events").insert({
      user_id: params.userId,
      action: params.action,
      target_type: params.targetType,
      target_id: params.targetId ?? null,
      target_name: params.targetName ?? null,
      metadata: params.metadata ?? {},
    });
  } catch {
    // Audit write should never break primary control-plane response
  }
}
