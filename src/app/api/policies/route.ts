import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createPolicySchema } from "@/lib/validation";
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

  const { data, error } = await supabase
    .from("policy_templates")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ policies: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createPolicySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid policy blueprint." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const { data, error } = await supabase
    .from("policy_templates")
    .insert({
      user_id: user.id,
      name: d.name,
      description: d.description,
      max_rpm: d.max_rpm,
      hourly_budget_usd: d.hourly_budget_usd,
      daily_budget_usd: d.daily_budget_usd,
      blocked_tools: d.blocked_tools.map((t) => t.toLowerCase()),
      allow_tools: d.allow_tools.map((t) => t.toLowerCase()),
      pii_redaction: d.pii_redaction,
      prompt_injection_guard: d.prompt_injection_guard,
      max_tokens_per_request: d.max_tokens_per_request,
      congestion_mode: d.congestion_mode,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent(supabase, {
    userId: user.id,
    action: "POLICY_CREATED",
    targetType: "policy",
    targetId: data.id,
    targetName: data.name,
  });

  return NextResponse.json({ policy: data }, { status: 201 });
}
