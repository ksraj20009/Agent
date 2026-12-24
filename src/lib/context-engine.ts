import { redactSecrets } from "./inspection";
import { redactPiiText } from "./security-shields";

export type PromptIntent =
  | "code"
  | "debug"
  | "architecture"
  | "code_review"
  | "image"
  | "video"
  | "research"
  | "planning"
  | "writing"
  | "marketing";

export type TargetPlatform =
  | "chatgpt"
  | "claude"
  | "gemini"
  | "perplexity"
  | "antigravity"
  | "midjourney"
  | "runway"
  | "universal";

export interface MemoryNote {
  id: string;
  text: string;
  sourceIntent?: string;
  createdAt: string;
}

export interface ContextProfile {
  user_id?: string;
  display_role: string;
  goals: string;
  tech_stack: string;
  brand_voice: string;
  constraints: string;
  image_video_style: string;
  memory_notes: MemoryNote[];
  auto_pii_scrub: boolean;
}

export const PLATFORM_LINKS: Record<
  TargetPlatform,
  { label: string; url: string; short: string; tip: string }
> = {
  chatgpt: {
    label: "ChatGPT",
    short: "ChatGPT",
    url: "https://chatgpt.com/",
    tip: "Paste into ChatGPT, review, and press Enter (100% ToS-safe).",
  },
  claude: {
    label: "Claude",
    short: "Claude",
    url: "https://claude.ai/new",
    tip: "Claude excels at structured XML tags and code architecture.",
  },
  gemini: {
    label: "Google Gemini",
    short: "Gemini",
    url: "https://gemini.google.com/app",
    tip: "Great for multimodal analysis, images, video briefs, and research.",
  },
  perplexity: {
    label: "Perplexity",
    short: "Perplexity",
    url: "https://www.perplexity.ai/",
    tip: "Auto-adds citation, recency, and comparison-table instructions.",
  },
  antigravity: {
    label: "Antigravity IDE",
    short: "Antigravity",
    url: "",
    tip: "Paste straight into Antigravity chat or pair with /api/v1/mcp.",
  },
  midjourney: {
    label: "Midjourney / Image",
    short: "Image Gen",
    url: "https://www.midjourney.com/",
    tip: "Includes subject, composition, lighting, lens, and negative prompts.",
  },
  runway: {
    label: "Runway / Sora / Video",
    short: "Video Gen",
    url: "https://app.runwayml.com/",
    tip: "Includes shot breakdown, camera movement, pacing, and continuity.",
  },
  universal: {
    label: "Any AI Tool",
    short: "Universal",
    url: "",
    tip: "Works with DeepSeek, Grok, Mistral, Copilot, Cursor, or local Ollama.",
  },
};

const INTENT_RULES: Array<{ intent: PromptIntent; regex: RegExp }> = [
  {
    intent: "video",
    regex: /\b(video|reel|short|clip|runway|sora|veo|kling|storyboard|camera pan|timelapse|animation|b-roll|demo video)\b/i,
  },
  {
    intent: "image",
    regex: /\b(image|logo|poster|thumbnail|photo|midjourney|flux|dalle|illustration|banner|ui mockup|icon|aspect ratio|render)\b/i,
  },
  {
    intent: "code_review",
    regex: /\b(review|audit|security check|vulnerab|coderabbit|pr review|lint|refactor check)\b/i,
  },
  {
    intent: "debug",
    regex: /\b(bug|error|fix|crash|broken|exception|stack trace|not working|500|403|404|429|timeout|debug)\b/i,
  },
  {
    intent: "architecture",
    regex: /\b(architect|schema|database|system design|scale|rls|migration|monorepo|microservice|infra|free tier)\b/i,
  },
  {
    intent: "code",
    regex: /\b(build|code|app|website|api|route|component|react|next\.?js|python|typescript|sql|extension|script|function|feature|deploy)\b/i,
  },
  {
    intent: "research",
    regex: /\b(research|compare|competitor|market|source|cite|benchmark|paper|study|vs\b|alternatives)\b/i,
  },
  {
    intent: "marketing",
    regex: /\b(viral|launch|tweet|thread|reddit|linkedin|product hunt|landing copy|growth|hook|pitch|sales|ads)\b/i,
  },
  {
    intent: "writing",
    regex: /\b(write|email|blog|essay|summary|caption|script|reply|proposal|documentation|readme|guide)\b/i,
  },
];

export function classifyIntent(rawPrompt: string): PromptIntent {
  for (const rule of INTENT_RULES) {
    if (rule.regex.test(rawPrompt)) {
      return rule.intent;
    }
  }
  return "planning";
}

function getIntentChecklist(intent: PromptIntent): string[] {
  switch (intent) {
    case "code":
      return [
        "Produce complete, working, production-ready code (no placeholders or fake/hardcoded data).",
        "Handle loading, empty, validation, and error states cleanly.",
        "Follow security best practices (input validation, least privilege, no hardcoded secrets).",
        "Finish with concrete verification steps (lint, typecheck, build, and tests).",
      ];
    case "debug":
      return [
        "Identify the exact root cause before editing code.",
        "Show the minimal, surgical fix with exact file/line changes.",
        "Add a regression check or test command proving the issue is resolved.",
        "Call out any related edge case that could trigger the same bug.",
      ];
    case "architecture":
      return [
        "Optimize for $0 / free-tier sustainability and minimal operational overhead.",
        "Include data model, security/auth boundaries, failure modes, and scaling path.",
        "Compare 2 options briefly, recommend 1 clearly, and state trade-offs.",
      ];
    case "code_review":
      return [
        "Inspect for security issues (secrets, SQLi, XSS, SSRF, auth/RLS gaps).",
        "Flag bugs, race conditions, N+1 queries, weak typing, and missing error handling.",
        "Group findings by CRITICAL / HIGH / MEDIUM / LOW with exact fix snippets.",
      ];
    case "image":
      return [
        "Specify exact subject, foreground/background composition, lighting, color palette, lens/framing, and aspect ratio.",
        "Include crisp negative constraints (no garbled text, no watermarks, no extra limbs, no clutter).",
        "Deliver 2 prompt variations: Minimal Clean & High-Impact Dramatic.",
      ];
    case "video":
      return [
        "Provide second-by-second shot list (Hook 0–3s, Core Action, Payoff/CTA).",
        "Specify camera motion, lighting continuity, pacing, and on-screen caption text.",
        "Optimize for vertical 9:16 Reels/Shorts AND horizontal 16:9 widescreen.",
      ];
    case "research":
      return [
        "Cite primary official sources and URLs with dates for every factual claim.",
        "Summarize findings in a scannable comparison table first.",
        "Separate verified facts from assumptions or missing information.",
      ];
    case "marketing":
      return [
        "Lead with a scroll-stopping hook tailored to a real pain point.",
        "Keep language crisp, authentic, non-spammy, and mobile-skimmable.",
        "End with 1 clear low-friction call to action and zero hype fluff.",
      ];
    case "writing":
      return [
        "Write clear, human, concise prose matched to the audience.",
        "Use crisp headings and short paragraphs for easy mobile reading.",
        "Eliminate filler phrases and highlight the key takeaway at the top.",
      ];
    default:
      return [
        "Break the goal into concrete, ordered steps with clear deliverables.",
        "Flag any blockers, legal/ToS risks, or hidden costs upfront.",
        "Recommend the fastest, lowest-cost path first.",
      ];
  }
}

export interface EnhancedPromptResult {
  intent: PromptIntent;
  enhancedPrompt: string;
  piiRedactedCount: number;
  piiTypes: string[];
  injectedFields: string[];
  qualityScore: number;
}

export function enhancePromptWithContext(
  rawPrompt: string,
  profile: ContextProfile,
  platform: TargetPlatform,
  intentOverride?: PromptIntent
): EnhancedPromptResult {
  const intent = intentOverride ?? classifyIntent(rawPrompt);
  let cleanRaw = rawPrompt.trim();
  let piiRedactedCount = 0;
  let piiTypes: string[] = [];

  if (profile.auto_pii_scrub) {
    const secretClean = redactSecrets(cleanRaw);
    if (secretClean !== cleanRaw) {
      piiRedactedCount += 1;
      piiTypes.push("api_key");
      cleanRaw = secretClean;
    }
    const pii = redactPiiText(cleanRaw);
    cleanRaw = pii.text;
    piiRedactedCount += pii.count;
    piiTypes = Array.from(new Set([...piiTypes, ...pii.types]));
  }

  const injectedFields: string[] = [];
  const contextLines: string[] = [];

  if (profile.display_role.trim()) {
    contextLines.push(`- Role: ${profile.display_role.trim()}`);
    injectedFields.push("role");
  }
  if (profile.goals.trim()) {
    contextLines.push(`- Core Goals: ${profile.goals.trim()}`);
    injectedFields.push("goals");
  }
  if (profile.tech_stack.trim() && ["code", "debug", "architecture", "code_review", "planning"].includes(intent)) {
    contextLines.push(`- Tech Stack: ${profile.tech_stack.trim()}`);
    injectedFields.push("tech_stack");
  }
  if (profile.brand_voice.trim() && ["writing", "marketing", "planning", "video", "image"].includes(intent)) {
    contextLines.push(`- Brand / Voice: ${profile.brand_voice.trim()}`);
    injectedFields.push("brand_voice");
  }
  if (profile.image_video_style.trim() && ["image", "video"].includes(intent)) {
    contextLines.push(`- Visual Style: ${profile.image_video_style.trim()}`);
    injectedFields.push("image_video_style");
  }
  if (profile.constraints.trim()) {
    contextLines.push(`- Hard Constraints: ${profile.constraints.trim()}`);
    injectedFields.push("constraints");
  }

  const recentMemory = (profile.memory_notes ?? []).slice(0, 6);
  if (recentMemory.length > 0) {
    injectedFields.push(`memory(${recentMemory.length})`);
  }

  const checklist = getIntentChecklist(intent);
  let enhancedPrompt = "";

  if (platform === "claude") {
    const parts: string[] = [`<task_intent>${intent.toUpperCase()}</task_intent>`];
    if (contextLines.length > 0) {
      parts.push(`<user_context>\n${contextLines.join("\n")}\n</user_context>`);
    }
    if (recentMemory.length > 0) {
      parts.push(
        `<remembered_decisions>\n${recentMemory.map((m) => `- ${m.text}`).join("\n")}\n</remembered_decisions>`
      );
    }
    parts.push(`<request>\n${cleanRaw}\n</request>`);
    parts.push(
      `<requirements>\n${checklist.map((c) => `- ${c}`).join("\n")}\n</requirements>`
    );
    enhancedPrompt = parts.join("\n\n");
  } else if (platform === "midjourney" || (intent === "image" && platform !== "perplexity")) {
    enhancedPrompt = [
      `SUBJECT & ACTION: ${cleanRaw}`,
      profile.image_video_style.trim()
        ? `VISUAL STYLE: ${profile.image_video_style.trim()}`
        : `VISUAL STYLE: ultra-crisp modern product design, cinematic volumetric lighting, razor-sharp focus, clean editorial composition`,
      `CONSTRAINTS: ${profile.constraints.trim() || "high contrast, legible layout, balanced whitespace"}`,
      `NEGATIVE PROMPT: no watermarks, no blurry text, no distorted anatomy, no low-res artifacts, no cluttered background`,
      `OUTPUT: Provide 2 optimized prompts (16:9 desktop hero + 9:16 mobile reel) with exact --ar and lighting parameters.`,
    ].join("\n\n");
  } else if (platform === "runway" || intent === "video") {
    enhancedPrompt = [
      `VIDEO BRIEF: ${cleanRaw}`,
      profile.image_video_style.trim()
        ? `AESTHETIC & PALETTE: ${profile.image_video_style.trim()}`
        : `AESTHETIC & PALETTE: sleek high-contrast dark mode aesthetic, smooth kinetic typography, crisp motion graphics`,
      `SHOT STRUCTURE:\n- 0–3s HOOK: bold visual problem statement\n- 3–12s CORE DEMO: fast step-by-step payoff\n- 12–20s RESULT & CTA: clear memorable outcome`,
      `NEGATIVE CONSTRAINTS: no jittery camera shake, no unreadable tiny text, consistent visual theme across cuts.`,
      `REQUIREMENTS:\n${checklist.map((c) => `- ${c}`).join("\n")}`,
    ].join("\n\n");
  } else {
    const sections: string[] = [
      `### Role & Intent\nAct as a senior specialist for this **${intent.replace("_", " ")}** task${
        platform === "perplexity" ? " with verified web citations and source links." : "."
      }`,
    ];
    if (contextLines.length > 0) {
      sections.push(`### Persistent Context (AgentWall Vault)\n${contextLines.join("\n")}`);
    }
    if (recentMemory.length > 0) {
      sections.push(
        `### Memory From Prior Replies\n${recentMemory.map((m) => `- ${m.text}`).join("\n")}`
      );
    }
    sections.push(`### Task Request\n${cleanRaw}`);
    sections.push(
      `### Quality & Safety Checklist\n${checklist.map((c) => `- [ ] ${c}`).join("\n")}`
    );
    if (platform === "perplexity") {
      sections.push(`### Output Format\n1. Direct answer first (2 sentences)\n2. Comparison table with cited URLs\n3. Recommended action plan`);
    }
    enhancedPrompt = sections.join("\n\n");
  }

  const qualityScore = Math.min(
    100,
    45 +
      (cleanRaw.length >= 40 ? 15 : 8) +
      Math.min(25, injectedFields.length * 5) +
      (platform !== "universal" ? 10 : 5) +
      (profile.auto_pii_scrub ? 5 : 0)
  );

  return {
    intent,
    enhancedPrompt,
    piiRedactedCount,
    piiTypes,
    injectedFields,
    qualityScore,
  };
}

export interface ReplyAnalysis {
  decisions: string[];
  actionItems: string[];
  openQuestions: string[];
  codeBlockCount: number;
  newMemoryNotes: MemoryNote[];
  nextSuggestedPrompt: string;
}

export function analyzeReplyAndDraftNext(
  replyText: string,
  originalPrompt: string,
  intent: PromptIntent,
  profile: ContextProfile
): ReplyAnalysis {
  const safeReply = redactSecrets(replyText.trim());
  const codeBlockCount = (safeReply.match(/```/g) ?? []).length / 2;

  const lines = safeReply
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-*#>\s\d.]+/, "").trim())
    .filter((l) => l.length >= 12 && l.length <= 240);

  const decisions: string[] = [];
  const actionItems: string[] = [];
  const openQuestions: string[] = [];

  for (const line of lines) {
    if (/\?$/.test(line) && openQuestions.length < 4) {
      openQuestions.push(line);
      continue;
    }
    if (/\b(decided|recommend|chosen|use |switch to|selected|confirmed|built|created|passed|deployed)\b/i.test(line) && decisions.length < 5) {
      decisions.push(line);
      continue;
    }
    if (/\b(todo|next|missing|need to|should|fix|warning|error|issue|step \d|pending|left to|add )\b/i.test(line) && actionItems.length < 5) {
      actionItems.push(line);
    }
  }

  const nowIso = new Date().toISOString();
  const candidates = [...decisions.slice(0, 2), ...actionItems.slice(0, 1)];
  const newMemoryNotes: MemoryNote[] = candidates.map((text, idx) => ({
    id: `mem_${Date.now()}_${idx}`,
    text: text.slice(0, 180),
    sourceIntent: intent,
    createdAt: nowIso,
  }));

  const followUpParts: string[] = [
    `Continuing our **${intent.replace("_", " ")}** task ("${originalPrompt.slice(0, 100)}").`,
  ];
  if (decisions.length > 0) {
    followUpParts.push(`Confirmed decisions to preserve:\n${decisions.slice(0, 3).map((d) => `- ${d}`).join("\n")}`);
  }
  if (openQuestions.length > 0) {
    followUpParts.push(`Proceed with your recommended default on these open questions unless risky:\n${openQuestions.slice(0, 2).map((q) => `- ${q}`).join("\n")}`);
  }
  if (actionItems.length > 0) {
    followUpParts.push(`Now execute these remaining items completely with zero placeholders:\n${actionItems.slice(0, 4).map((a) => `- [ ] ${a}`).join("\n")}`);
  } else {
    followUpParts.push(`Review what you just produced for bugs, security gaps, mobile responsiveness, and missing edge cases—then give me the final verified version and test steps.`);
  }
  if (profile.constraints.trim()) {
    followUpParts.push(`Constraints: ${profile.constraints.trim()}`);
  }

  return {
    decisions,
    actionItems,
    openQuestions,
    codeBlockCount: Math.floor(codeBlockCount),
    newMemoryNotes,
    nextSuggestedPrompt: followUpParts.join("\n\n"),
  };
}

export interface GoalStep {
  id: string;
  title: string;
  prompt: string;
  status: "pending" | "done";
}

export function buildGoalPlan(
  goalTitle: string,
  profile: ContextProfile,
  platform: TargetPlatform
): GoalStep[] {
  const intent = classifyIntent(goalTitle);
  const templates: Array<{ title: string; raw: string }> =
    intent === "image" || intent === "video"
      ? [
          { title: "Define concept & hook", raw: `Brainstorm 3 high-impact visual hooks for: ${goalTitle}` },
          { title: "Lock style & palette", raw: `Define exact art direction, lighting, typography, and negative prompts for: ${goalTitle}` },
          { title: "Generate hero prompt", raw: `Create final production image/video generation prompts (16:9 + 9:16) for: ${goalTitle}` },
          { title: "Add captions & polish", raw: `Write punchy frame captions, voiceover script, and CTA for: ${goalTitle}` },
        ]
      : intent === "marketing"
      ? [
          { title: "Pinpoint audience & pain", raw: `Define the sharp pain point and ideal early adopters for: ${goalTitle}` },
          { title: "Draft viral launch hook", raw: `Write 5 scroll-stopping hooks for X, Reddit, and Shorts for: ${goalTitle}` },
          { title: "Write launch thread & post", raw: `Draft the full Product Hunt + Reddit + LinkedIn launch posts for: ${goalTitle}` },
          { title: "Build 7-day distribution plan", raw: `Create a ₹0 daily distribution checklist for: ${goalTitle}` },
        ]
      : [
          { title: "Plan architecture & constraints", raw: `Design the leanest $0 free-tier architecture and ToS-safe plan for: ${goalTitle}` },
          { title: "Build core working slice", raw: `Implement the core real working backend + UI (zero fake data) for: ${goalTitle}` },
          { title: "Security & code review", raw: `Review the implementation for secrets, injection, RLS, auth, and bugs for: ${goalTitle}` },
          { title: "Test mobile & edge cases", raw: `Write end-to-end verification tests and mobile responsiveness checks for: ${goalTitle}` },
          { title: "Launch & demo script", raw: `Create final deploy checklist, README guide, and 20-second demo script for: ${goalTitle}` },
        ];

  return templates.map((item, idx) => ({
    id: `step_${idx + 1}`,
    title: item.title,
    status: "pending" as const,
    prompt: enhancePromptWithContext(item.raw, profile, platform, intent).enhancedPrompt,
  }));
}
