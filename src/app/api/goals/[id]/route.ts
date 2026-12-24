import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const patchSchema = z.object({
  steps: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        prompt: z.string(),
        status: z.enum(["pending", "done"]),
      })
    )
    .optional(),
  status: z.enum(["ACTIVE", "COMPLETED", "PAUSED"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "Invalid goal ID." }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (parsed.data.steps) {
    patch.steps = parsed.data.steps;
    const allDone = parsed.data.steps.length > 0 && parsed.data.steps.every((s) => s.status === "done");
    patch.status = allDone ? "COMPLETED" : "ACTIVE";
  }
  if (parsed.data.status) patch.status = parsed.data.status;

  const { data, error } = await supabase
    .from("goal_queues")
    .update(patch)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 404 });
  return NextResponse.json({ goal: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "Invalid goal ID." }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await supabase.from("goal_queues").delete().eq("id", id).eq("user_id", user.id);
  return NextResponse.json({ deleted: true });
}
