import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { buildGoalPlan, type ContextProfile, type MemoryNote, type TargetPlatform } from "@/lib/context-engine";

const createGoalSchema = z.object({
  title: z.string().trim().min(3).max(160),
  target_platform: z
    .enum(["chatgpt", "claude", "gemini", "perplexity", "antigravity", "midjourney", "runway", "universal"])
    .default("chatgpt"),
});

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("goal_queues")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ goals: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createGoalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid goal." }, { status: 400 });
  }

  const { data: ctxRow } = await supabase
    .from("context_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  const profile: ContextProfile = {
    display_role: ctxRow?.display_role ?? "",
    goals: ctxRow?.goals ?? "",
    tech_stack: ctxRow?.tech_stack ?? "",
    brand_voice: ctxRow?.brand_voice ?? "",
    constraints: ctxRow?.constraints ?? "",
    image_video_style: ctxRow?.image_video_style ?? "",
    memory_notes: Array.isArray(ctxRow?.memory_notes) ? (ctxRow.memory_notes as MemoryNote[]) : [],
    auto_pii_scrub: ctxRow?.auto_pii_scrub ?? true,
  };

  const steps = buildGoalPlan(parsed.data.title, profile, parsed.data.target_platform as TargetPlatform);

  const { data, error } = await supabase
    .from("goal_queues")
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      target_platform: parsed.data.target_platform,
      steps,
      status: "ACTIVE",
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ goal: data }, { status: 201 });
}
