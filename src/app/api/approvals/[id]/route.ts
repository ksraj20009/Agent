import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { approvalDecisionSchema } from "@/lib/validation";
import { logAuditEvent } from "@/lib/audit";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid approval ID." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = approvalDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Status must be APPROVED or REJECTED." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("pending_approvals")
    .update({
      status: parsed.data.status,
      decision_note: parsed.data.decision_note ?? null,
      decided_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.code === "PGRST116" ? "Approval not found." : error.message },
      { status: error.code === "PGRST116" ? 404 : 500 }
    );
  }

  await logAuditEvent(supabase, {
    userId: user.id,
    action: `APPROVAL_${parsed.data.status}`,
    targetType: "approval",
    targetId: data.id,
    targetName: data.tool_name ?? data.matched_rule,
    metadata: { agent: data.agent_name, note: parsed.data.decision_note ?? null },
  });

  return NextResponse.json({ approval: data });
}
