import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { killSwitchSchema } from "@/lib/validation";
import { logAuditEvent } from "@/lib/audit";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data } = await supabase
    .from("workspace_settings")
    .select("master_kill_switch, updated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  return NextResponse.json({
    master_kill_switch: Boolean(data?.master_kill_switch),
    updated_at: data?.updated_at ?? null,
  });
}

export async function PATCH(request: Request) {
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

  const parsed = killSwitchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "master_kill_switch boolean is required." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("workspace_settings")
    .upsert(
      {
        user_id: user.id,
        master_kill_switch: parsed.data.master_kill_switch,
      },
      { onConflict: "user_id" }
    )
    .select("master_kill_switch, updated_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent(supabase, {
    userId: user.id,
    action: data.master_kill_switch ? "MASTER_KILL_SWITCH_ON" : "MASTER_KILL_SWITCH_OFF",
    targetType: "workspace",
    targetId: user.id,
    targetName: "Master Kill Switch",
  });

  return NextResponse.json({
    master_kill_switch: Boolean(data.master_kill_switch),
    updated_at: data.updated_at,
  });
}
