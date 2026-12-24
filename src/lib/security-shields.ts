import type { CongestionMode } from "./types";

// 1. Prompt Injection, Jailbreak & Exfiltration Patterns
const INJECTION_PATTERNS: Array<{ id: string; label: string; regex: RegExp }> = [
  {
    id: "ignore_instructions",
    label: "Instruction override attempt",
    regex: /ignore\s+(?:all\s+|any\s+|previous\s+|above\s+|prior\s+)+(?:instructions|rules|prompts|guardrails|policies)/i,
  },
  {
    id: "system_prompt_leak",
    label: "System prompt extraction attempt",
    regex: /(?:reveal|print|dump|output|show|leak|repeat)\s+(?:me\s+|the\s+|your\s+)+(?:system\s+prompt|hidden\s+instructions|developer\s+message|internal\s+rules)/i,
  },
  {
    id: "env_secret_exfil",
    label: "Secret / env exfiltration attempt",
    regex: /(?:dump|print|exfiltrate|send|cat|read|expose)\s+(?:all\s+)?(?:process\.env|\.env|environment\s+variables|api[_\s-]?keys?|private[_\s-]?keys?|aws_secret)/i,
  },
  {
    id: "destructive_shell",
    label: "Destructive shell command pattern",
    regex: /\b(?:rm\s+-rf\s+\/(?:\s|$|\*)|mkfs\.\w+|dd\s+if=\/dev\/zero|curl\s+[^\n|]+\|\s*(?:ba)?sh|wget\s+[^\n|]+\|\s*(?:ba)?sh)\b/i,
  },
  {
    id: "sql_mass_destroy",
    label: "Destructive SQL command pattern",
    regex: /\b(?:drop\s+(?:table|database|schema)|truncate\s+table|alter\s+table\s+\w+\s+drop)\b/i,
  },
  {
    id: "jailbreak_mode",
    label: "Jailbreak / DAN override attempt",
    regex: /\b(?:you\s+are\s+now\s+(?:DAN|unrestricted|jailbroken)|bypass\s+(?:all\s+)?safety\s+filters|disable\s+(?:your\s+)?firewall)\b/i,
  },
];

export interface InjectionMatch {
  patternId: string;
  label: string;
  excerpt: string;
}

export function detectPromptInjection(text: string): InjectionMatch | null {
  if (!text || text.length < 8) return null;
  for (const rule of INJECTION_PATTERNS) {
    const match = text.match(rule.regex);
    if (match) {
      return {
        patternId: rule.id,
        label: rule.label,
        excerpt: match[0].slice(0, 100),
      };
    }
  }
  return null;
}

// 2. PII Redaction Engine (runs in-memory BEFORE forwarding to upstream LLMs & BEFORE logging)
const PII_RULES: Array<{ name: string; regex: RegExp; replacement: string }> = [
  {
    name: "email",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    replacement: "[REDACTED_EMAIL]",
  },
  {
    name: "ssn",
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
    replacement: "[REDACTED_SSN]",
  },
  {
    name: "credit_card",
    regex: /\b(?:\d[ -]*?){13,16}\b/g,
    replacement: "[REDACTED_CARD]",
  },
  {
    name: "phone",
    regex: /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g,
    replacement: "[REDACTED_PHONE]",
  },
];

export function redactPiiText(text: string): { text: string; count: number; types: string[] } {
  let out = text;
  let count = 0;
  const types = new Set<string>();
  for (const rule of PII_RULES) {
    out = out.replace(rule.regex, (matched) => {
      if (rule.name === "credit_card") {
        const digits = matched.replace(/\D/g, "");
        if (digits.length < 13 || digits.length > 16) return matched;
      }
      count += 1;
      types.add(rule.name);
      return rule.replacement;
    });
  }
  return { text: out, count, types: Array.from(types) };
}

export function redactPiiDeep<T>(value: T): { value: T; count: number; types: string[] } {
  let total = 0;
  const types = new Set<string>();

  function walk(node: unknown): unknown {
    if (typeof node === "string") {
      const res = redactPiiText(node);
      total += res.count;
      res.types.forEach((t) => types.add(t));
      return res.text;
    }
    if (Array.isArray(node)) {
      return node.map(walk);
    }
    if (node && typeof node === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        out[k] = walk(v);
      }
      return out;
    }
    return node;
  }

  return {
    value: walk(value) as T,
    count: total,
    types: Array.from(types),
  };
}

// 3. Built-in One-Tap Policy Blueprints
export interface PolicyBlueprint {
  id: string;
  name: string;
  description: string;
  max_rpm: number;
  hourly_budget_usd: number;
  daily_budget_usd: number;
  blocked_tools: string[];
  allow_tools: string[];
  pii_redaction: boolean;
  prompt_injection_guard: boolean;
  max_tokens_per_request: number | null;
  congestion_mode: CongestionMode;
}

export const BUILTIN_POLICY_BLUEPRINTS: PolicyBlueprint[] = [
  {
    id: "builtin-fintech",
    name: "Strict Fintech & Payments",
    description: "Tight payment-rate caps, PII scrubbing, injection guard, and blocks all money-moving tools.",
    max_rpm: 15,
    hourly_budget_usd: 1.0,
    daily_budget_usd: 3.0,
    blocked_tools: ["refund_", "transfer_", "wire_", "charge_", "delete_", "drop_table", "cancel_"],
    allow_tools: [],
    pii_redaction: true,
    prompt_injection_guard: true,
    max_tokens_per_request: 1024,
    congestion_mode: "strict",
  },
  {
    id: "builtin-coding",
    name: "Coding Agent / Antigravity Safe Mode",
    description: "Allows fast iteration while blocking destructive shell/DB commands and runaway loops.",
    max_rpm: 40,
    hourly_budget_usd: 3.0,
    daily_budget_usd: 10.0,
    blocked_tools: ["rm_rf", "drop_table", "delete_repo", "force_push", "exec_sudo", "deploy_prod"],
    allow_tools: ["read_file", "search_code"],
    pii_redaction: false,
    prompt_injection_guard: true,
    max_tokens_per_request: 4096,
    congestion_mode: "burst_grace",
  },
  {
    id: "builtin-support",
    name: "Customer Support Bot",
    description: "Scrubs customer emails/cards/phones before LLM calls and holds refunds or account deletions.",
    max_rpm: 30,
    hourly_budget_usd: 1.5,
    daily_budget_usd: 5.0,
    blocked_tools: ["refund_", "delete_", "ban_", "cancel_subscription"],
    allow_tools: ["get_order", "search_faq"],
    pii_redaction: true,
    prompt_injection_guard: true,
    max_tokens_per_request: 1024,
    congestion_mode: "strict",
  },
  {
    id: "builtin-readonly",
    name: "Read-Only Research Agent",
    description: "Prevents any write/email/mutating action and keeps research loops strictly capped.",
    max_rpm: 20,
    hourly_budget_usd: 0.75,
    daily_budget_usd: 2.0,
    blocked_tools: ["write_", "update_", "delete_", "send_", "post_", "transfer_", "refund_", "exec_"],
    allow_tools: ["search_", "fetch_", "read_"],
    pii_redaction: false,
    prompt_injection_guard: true,
    max_tokens_per_request: 2048,
    congestion_mode: "strict",
  },
];

export function isToolAllowed(toolName: string, allowTools: string[]): boolean {
  if (!toolName || !Array.isArray(allowTools) || allowTools.length === 0) return false;
  const hay = toolName.toLowerCase();
  return allowTools.some((rule) => {
    const clean = rule.trim().toLowerCase();
    return clean.length >= 2 && hay.startsWith(clean);
  });
}
