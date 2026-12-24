import { z } from "zod";
import { DEFAULT_BLOCKED_TOOLS } from "./types";
import { validateUpstreamBaseUrl } from "./providers";

export const providerSchema = z.enum(["openai", "openrouter", "groq", "deepseek", "custom"]);

export const createAgentSchema = z
  .object({
    name: z.string().trim().min(1, "Agent name is required.").max(80, "Max 80 characters."),
    description: z.string().trim().max(400, "Max 400 characters.").optional().default(""),
    provider: providerSchema.default("openai"),
    upstream_base_url: z.string().trim().max(500).nullable().optional(),
    default_model: z.string().trim().min(1, "Default model is required.").max(120),
    max_rpm: z.coerce.number().int().min(1, "Minimum 1 RPM.").max(1000, "Maximum 1000 RPM.").default(30),
    daily_budget_usd: z.coerce
      .number()
      .min(0, "Budget cannot be negative.")
      .max(100000, "Max $100,000 daily cap.")
      .default(5),
    blocked_tools: z
      .array(z.string().trim().min(2, "Keywords must be at least 2 chars.").max(64))
      .max(50, "Maximum 50 blocked rules.")
      .optional()
      .default(DEFAULT_BLOCKED_TOOLS),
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
    daily_budget_usd: z.coerce.number().min(0).max(100000).optional(),
    blocked_tools: z
      .array(z.string().trim().min(2).max(64))
      .max(50)
      .optional(),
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
