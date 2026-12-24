import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateWebhookSchema } from "@/lib/validation";
import { dispatchSingleWebhook } from "@/lib/webhooks";
import { logAuditEvent } from "@/lib/audit";
import type { AlertWebhook } from "@/lib/types";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid webhook ID." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateWebhookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid webhook update." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("alert_webhooks")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }

  return NextResponse.json({ webhook: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid webhook ID." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase
    .from("alert_webhooks")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent(supabase, {
    userId: user.id,
    action: "WEBHOOK_DELETED",
    targetType: "webhook",
    targetId: id,
  });

  return NextResponse.json({ deleted: true });
}

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid webhook ID." }, { status: 400 });
  }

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
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Webhook not found." }, { status: 404 });
  }

  const hook = data as AlertWebhook;
  const result = await dispatchSingleWebhook(
    {
      id: hook.id,
      url: hook.url,
      format: hook.format,
      signing_secret: hook.signing_secret,
      events: hook.events,
    },
    {
      event: "AGENTGATE_TEST_ALERT",
      agentName: "AgentGate Control Plane",
      protocol: "rest_guard",
      message: "Live test alert delivered successfully from your AgentGate dashboard.",
      spendUsd: 0,
      httpStatus: 200,
      timestamp: new Date().toISOString(),
    }
  );

  await supabase
    .from("alert_webhooks")
    .update({
      last_triggered_at: new Date().toISOString(),
      last_status: result.status || null,
    })
    .eq("id", hook.id)
    .eq("user_id", user.id);

  await logAuditEvent(supabase, {
    userId: user.id,
    action: "WEBHOOK_TESTED",
    targetType: "webhook",
    targetId: hook.id,
    targetName: hook.name,
    metadata: { ok: result.ok, http_status: result.status },
  });

  return NextResponse.json({ ok: result.ok, status: result.status });
}
