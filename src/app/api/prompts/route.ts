import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  analyzeReplyAndDraftNext,
  enhancePromptWithContext,
  type ContextProfile,
  type MemoryNote,
  type PromptIntent,
  type TargetPlatform,
} from "@/lib/context-engine";

const enhanceSchema = z.object({
  mode: z.enum(["enhance", "analyze"]).default("enhance"),
  raw_prompt: z.string().trim().min(2).max(8000),
  platform: z
    .enum(["chatgpt", "claude", "gemini", "perplexity", "antigravity", "midjourney", "runway", "universal"])
    .default("chatgpt"),
  intent: z
    .enum(["code", "debug", "architecture", "code_review", "image", "video", "research", "planning", "writing", "marketing"])
    .optional(),
  reply_text: z.string().trim().max(8000).optional(),
  history_id: z.string().uuid().optional(),
});

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("prompt_history")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ history: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = enhanceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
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
    constraints: ctxRow?.constraints ?? "Mobile-first, zero fake data, concise steps, $0 free-tier architecture",
    image_video_style: ctxRow?.image_video_style ?? "",
    memory_notes: Array.isArray(ctxRow?.memory_notes) ? (ctxRow.memory_notes as MemoryNote[]) : [],
    auto_pii_scrub: ctxRow?.auto_pii_scrub ?? true,
  };

  const d = parsed.data;

  if (d.mode === "analyze" && d.reply_text) {
    const intent = (d.intent ?? "planning") as PromptIntent;
    const analysis = analyzeReplyAndDraftNext(d.reply_text, d.raw_prompt, intent, profile);

    const existing = profile.memory_notes ?? [];
    const merged = [...analysis.newMemoryNotes, ...existing].slice(0, 40);

    await supabase.from("context_profiles").upsert(
      {
        user_id: user.id,
        display_role: profile.display_role,
        goals: profile.goals,
        tech_stack: profile.tech_stack,
        brand_voice: profile.brand_voice,
        constraints: profile.constraints,
        image_video_style: profile.image_video_style,
        auto_pii_scrub: profile.auto_pii_scrub,
        memory_notes: merged,
      },
      { onConflict: "user_id" }
    );

    if (d.history_id) {
      await supabase
        .from("prompt_history")
        .update({
          reply_excerpt: d.reply_text.slice(0, 7500),
          extracted_insights: {
            decisions: analysis.decisions,
            actionItems: analysis.actionItems,
            openQuestions: analysis.openQuestions,
            codeBlockCount: analysis.codeBlockCount,
          },
          next_suggested_prompt: analysis.nextSuggestedPrompt.slice(0, 7500),
        })
        .eq("id", d.history_id)
        .eq("user_id", user.id);
    }

    return NextResponse.json({
      analysis,
      memory_notes: merged,
    });
  }

  const enhanced = enhancePromptWithContext(
    d.raw_prompt,
    profile,
    d.platform as TargetPlatform,
    d.intent as PromptIntent | undefined
  );

  const { data: saved, error } = await supabase
    .from("prompt_history")
    .insert({
      user_id: user.id,
      intent: enhanced.intent,
      target_platform: d.platform,
      raw_prompt: d.raw_prompt,
      enhanced_prompt: enhanced.enhancedPrompt,
      pii_redacted_count: enhanced.piiRedactedCount,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    entry: saved,
    ...enhanced,
  });
}
