import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";

const contextSchema = z.object({
  display_role: z.string().trim().max(200).default(""),
  goals: z.string().trim().max(2000).default(""),
  tech_stack: z.string().trim().max(1000).default(""),
  brand_voice: z.string().trim().max(1000).default(""),
  constraints: z.string().trim().max(1500).default(""),
  image_video_style: z.string().trim().max(1000).default(""),
  auto_pii_scrub: z.boolean().default(true),
  memory_notes: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().max(300),
        sourceIntent: z.string().optional(),
        createdAt: z.string(),
      })
    )
    .max(50)
    .optional(),
});

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data } = await supabase
    .from("context_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  return NextResponse.json({
    profile: data ?? {
      display_role: "",
      goals: "",
      tech_stack: "",
      brand_voice: "",
      constraints: "Mobile-first, zero fake data, concise steps, $0 free-tier architecture",
      image_video_style: "",
      memory_notes: [],
      auto_pii_scrub: true,
    },
  });
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = contextSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid context profile." }, { status: 400 });
  }

  const d = parsed.data;
  const upsertData: Record<string, unknown> = {
    user_id: user.id,
    display_role: d.display_role,
    goals: d.goals,
    tech_stack: d.tech_stack,
    brand_voice: d.brand_voice,
    constraints: d.constraints,
    image_video_style: d.image_video_style,
    auto_pii_scrub: d.auto_pii_scrub,
  };
  if (d.memory_notes !== undefined) upsertData.memory_notes = d.memory_notes;

  const { data, error } = await supabase
    .from("context_profiles")
    .upsert(upsertData, { onConflict: "user_id" })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await logAuditEvent(supabase, {
    userId: user.id,
    action: "CONTEXT_VAULT_UPDATED",
    targetType: "context",
    targetId: user.id,
    targetName: d.display_role || "Context Vault",
  });

  return NextResponse.json({ profile: data });
}
