import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createRuleSchema } from "@/lib/validation";
import { logAuditEvent } from "@/lib/audit";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("custom_guard_rules")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ rules: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createRuleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid rule." }, { status: 400 });
  }

  const d = parsed.data;
  if (d.is_regex) {
    try {
      new RegExp(d.pattern, "i");
    } catch {
      return NextResponse.json({ error: "Invalid regular expression syntax." }, { status: 400 });
    }
  }

  const { data, error } = await supabase
    .from("custom_guard_rules")
    .insert({
      user_id: user.id,
      agent_id: d.agent_id ?? null,
      name: d.name,
      pattern: d.pattern,
      action: d.action,
      is_regex: d.is_regex,
      enabled: d.enabled,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await logAuditEvent(supabase, {
    userId: user.id,
    action: "CUSTOM_RULE_CREATED",
    targetType: "rule",
    targetId: data.id,
    targetName: d.name,
    metadata: { action: d.action, is_regex: d.is_regex },
  });

  return NextResponse.json({ rule: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { id?: string; enabled?: boolean } | null;
  if (!body?.id || !UUID_REGEX.test(body.id) || typeof body.enabled !== "boolean") {
    return NextResponse.json({ error: "Invalid toggle payload." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("custom_guard_rules")
    .update({ enabled: body.enabled })
    .eq("id", body.id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 404 });
  return NextResponse.json({ rule: data });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "Invalid rule ID." }, { status: 400 });

  await supabase.from("custom_guard_rules").delete().eq("id", id).eq("user_id", user.id);
  return NextResponse.json({ deleted: true });
}
