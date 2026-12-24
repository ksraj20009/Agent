import { z } from "zod";
import { DEFAULT_BLOCKED_TOOLS } from "./types";
import { validateUpstreamBaseUrl } from "./providers";

export const providerSchema = z.enum([
  "openai",
  "anthropic",
  "gemini",
  "openrouter",
  "groq",
  "deepseek",
  "mistral",
  "xai",
  "together",
  "fireworks",
  "perplexity",
  "cerebras",
  "cohere",
  "custom",
]);

export const congestionModeSchema = z.enum(["strict", "burst_grace"]);

export const webhookFormatSchema = z.enum(["generic", "slack", "discord"]);

const toolListSchema = z
  .array(z.string().trim().min(2, "Keywords must be at least 2 chars.").max(64))
  .max(60, "Maximum 60 rules.");

const nullablePrice = z
  .union([z.coerce.number().min(0).max(10000), z.null(), z.literal("")])
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v));

const nullableMaxTokens = z
  .union([z.coerce.number().int().min(16).max(128000), z.null(), z.literal("")])
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v));

export const createAgentSchema = z
  .object({
    name: z.string().trim().min(1, "Agent name is required.").max(80, "Max 80 characters."),
    description: z.string().trim().max(400, "Max 400 characters.").optional().default(""),
    provider: providerSchema.default("openai"),
    upstream_base_url: z.string().trim().max(500).nullable().optional(),
    default_model: z.string().trim().min(1, "Default model is required.").max(120),
    max_rpm: z.coerce.number().int().min(1).max(1000).default(30),
    hourly_budget_usd: z.coerce.number().min(0).max(100000).default(2),
    daily_budget_usd: z.coerce.number().min(0).max(100000).default(5),
    custom_input_price_per_1m: nullablePrice,
    custom_output_price_per_1m: nullablePrice,
    blocked_tools: toolListSchema.optional().default(DEFAULT_BLOCKED_TOOLS),
    allow_tools: toolListSchema.optional().default([]),
    pii_redaction: z.boolean().optional().default(false),
    prompt_injection_guard: z.boolean().optional().default(true),
    max_tokens_per_request: nullableMaxTokens,
    congestion_mode: congestionModeSchema.optional().default("strict"),
    tags: z.array(z.string().trim().min(1).max(32)).max(12).optional().default([]),
    kill_switch: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.provider === "custom") {
      const check = validateUpstreamBaseUrl(data.upstream_base_url ?? "");
      if (!check.ok) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["upstream_base_url"],
          message: check.error,
        });
      }
    }
  });

export const updateAgentSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(400).optional(),
    provider: providerSchema.optional(),
    upstream_base_url: z.string().trim().max(500).nullable().optional(),
    default_model: z.string().trim().min(1).max(120).optional(),
    max_rpm: z.coerce.number().int().min(1).max(1000).optional(),
    hourly_budget_usd: z.coerce.number().min(0).max(100000).optional(),
    daily_budget_usd: z.coerce.number().min(0).max(100000).optional(),
    custom_input_price_per_1m: nullablePrice,
    custom_output_price_per_1m: nullablePrice,
    blocked_tools: toolListSchema.optional(),
    allow_tools: toolListSchema.optional(),
    pii_redaction: z.boolean().optional(),
    prompt_injection_guard: z.boolean().optional(),
    max_tokens_per_request: nullableMaxTokens,
    congestion_mode: congestionModeSchema.optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(12).optional(),
    kill_switch: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.provider === "custom" && data.upstream_base_url !== undefined) {
      const check = validateUpstreamBaseUrl(data.upstream_base_url ?? "");
      if (!check.ok) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["upstream_base_url"],
          message: check.error,
        });
      }
    } else if (data.upstream_base_url) {
      const check = validateUpstreamBaseUrl(data.upstream_base_url);
      if (!check.ok) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["upstream_base_url"],
          message: check.error,
        });
      }
    }
  });

export const killSwitchSchema = z.object({
  master_kill_switch: z.boolean(),
});

export const approvalDecisionSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  decision_note: z.string().trim().max(500).optional(),
});

export const createWebhookSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    url: z.string().trim().min(8).max(500),
    format: webhookFormatSchema.default("generic"),
    events: z.array(z.string().trim().min(2).max(80)).min(1).max(12),
    enabled: z.boolean().optional().default(true),
  })
  .superRefine((data, ctx) => {
    const check = validateUpstreamBaseUrl(data.url);
    if (!check.ok) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["url"],
        message: check.error,
      });
    }
  });

export const updateWebhookSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    url: z.string().trim().min(8).max(500).optional(),
    format: webhookFormatSchema.optional(),
    events: z.array(z.string().trim().min(2).max(80)).min(1).max(12).optional(),
    enabled: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.url !== undefined) {
      const check = validateUpstreamBaseUrl(data.url);
      if (!check.ok) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["url"],
          message: check.error,
        });
      }
    }
  });

export const createPolicySchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300).optional().default(""),
  max_rpm: z.coerce.number().int().min(1).max(1000).default(30),
  hourly_budget_usd: z.coerce.number().min(0).max(100000).default(2),
  daily_budget_usd: z.coerce.number().min(0).max(100000).default(5),
  blocked_tools: toolListSchema.optional().default(DEFAULT_BLOCKED_TOOLS),
  allow_tools: toolListSchema.optional().default([]),
  pii_redaction: z.boolean().optional().default(false),
  prompt_injection_guard: z.boolean().optional().default(true),
  max_tokens_per_request: nullableMaxTokens,
  congestion_mode: congestionModeSchema.optional().default("strict"),
});

export function parseBlockedToolsInput(raw: string): string[] {
  const unique = new Set<string>();
  for (const part of raw.split(/[,\n]+/)) {
    const cleaned = part.trim().toLowerCase();
    if (cleaned.length >= 2 && cleaned.length <= 64) {
      unique.add(cleaned);
    }
  }
  return Array.from(unique);
}
