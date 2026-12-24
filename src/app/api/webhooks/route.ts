import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createWebhookSchema } from "@/lib/validation";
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
    .from("alert_webhooks")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ webhooks: data ?? [] });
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createWebhookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid webhook config." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("alert_webhooks")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      url: parsed.data.url,
      format: parsed.data.format,
      events: parsed.data.events,
      enabled: parsed.data.enabled,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent(supabase, {
    userId: user.id,
    action: "WEBHOOK_CREATED",
    targetType: "webhook",
    targetId: data.id,
    targetName: data.name,
    metadata: { format: data.format, events: data.events },
  });

  return NextResponse.json({ webhook: data }, { status: 201 });
}
