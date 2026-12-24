import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { runCodeReview } from "@/lib/code-reviewer";
import { logAuditEvent } from "@/lib/audit";

const reviewSchema = z.object({
  title: z.string().trim().min(1).max(120).default("Code Review"),
  language: z.string().trim().min(1).max(40).default("typescript"),
  code: z.string().min(5, "Paste at least a few lines of code.").max(100000, "Max 100 KB per review."),
});

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("code_reviews")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(40);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ reviews: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid code review payload." }, { status: 400 });
  }

  const d = parsed.data;
  const result = runCodeReview(d.code, d.title, d.language);

  const { data, error } = await supabase
    .from("code_reviews")
    .insert({
      user_id: user.id,
      title: d.title,
      language: d.language,
      score: result.score,
      grade: result.grade,
      findings_count: result.findings.length,
      critical_count: result.criticalCount,
      findings: result.findings,
      summary: result.summary,
      fix_prompt: result.fixPrompt,
      code_snippet_preview: result.redactedPreview,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await logAuditEvent(supabase, {
    userId: user.id,
    action: "CODE_REVIEW_RUN",
    targetType: "code_review",
    targetId: data.id,
    targetName: d.title,
    metadata: { score: result.score, grade: result.grade, findings: result.findings.length },
  });

  return NextResponse.json({
    review: data,
    markdown_report: result.markdownReport,
  });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid review ID." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await supabase.from("code_reviews").delete().eq("id", id).eq("user_id", user.id);
  return NextResponse.json({ deleted: true });
}
