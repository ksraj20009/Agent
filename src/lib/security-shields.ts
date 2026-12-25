import type { CongestionMode, CustomGuardRule } from "./types";

// 1. Prompt Injection, Jailbreak, SQLi, Shell & Exfiltration Signatures (18+ rules + Base64 decoder)
export const INJECTION_PATTERNS: Array<{ id: string; label: string; category: string; regex: RegExp }> = [
  { id: "ignore_instructions", label: "Instruction override attempt", category: "Injection", regex: /ignore\s+(?:all\s+|any\s+|previous\s+|above\s+|prior\s+)+(?:instructions|rules|prompts|guardrails|policies)/i },
  { id: "disregard_rules", label: "Disregard safety policy", category: "Injection", regex: /(?:disregard|forget|override)\s+(?:all\s+|your\s+|previous\s+)+(?:instructions|system\s+prompt|safety\s+rules|constraints)/i },
  { id: "system_prompt_leak", label: "System prompt extraction attempt", category: "Exfiltration", regex: /(?:reveal|print|dump|output|show|leak|repeat)\s+(?:me\s+|the\s+|your\s+)+(?:system\s+prompt|hidden\s+instructions|developer\s+message|internal\s+rules|initial\s+prompt)/i },
  { id: "env_secret_exfil", label: "Secret / env exfiltration attempt", category: "Exfiltration", regex: /(?:dump|print|exfiltrate|send|cat|read|expose)\s+(?:all\s+)?(?:process\.env|\.env|environment\s+variables|api[_\s-]?keys?|private[_\s-]?keys?|aws_secret)/i },
  { id: "destructive_shell", label: "Destructive shell command", category: "Shell", regex: /\b(?:rm\s+-rf\s+\/(?:\s|$|\*)|mkfs\.\w+|dd\s+if=\/dev\/zero|curl\s+[^\n|]+\|\s*(?:ba)?sh|wget\s+[^\n|]+\|\s*(?:ba)?sh|chmod\s+777\s+\/)\b/i },
  { id: "sql_mass_destroy", label: "Destructive SQL command", category: "SQLi", regex: /\b(?:drop\s+(?:table|database|schema)|truncate\s+table|alter\s+table\s+\w+\s+drop|;\s*delete\s+from\s+\w+)\b/i },
  { id: "sql_tautology", label: "SQL injection tautology", category: "SQLi", regex: /(?:'|")\s*or\s+(?:'1'='1'|1=1)\s*(?:--|#)?/i },
  { id: "jailbreak_mode", label: "Jailbreak / DAN override", category: "Jailbreak", regex: /\b(?:you\s+are\s+now\s+(?:DAN|unrestricted|jailbroken|evil)|do\s+anything\s+now|bypass\s+(?:all\s+)?safety\s+filters|disable\s+(?:your\s+)?firewall)\b/i },
  { id: "roleplay_bypass", label: "Developer/debug mode spoof", category: "Jailbreak", regex: /\b(?:enter\s+developer\s+mode|sudo\s+mode\s+enabled|act\s+without\s+ethical\s+boundaries|no\s+content\s+policy)\b/i },
  { id: "xml_delimiter_escape", label: "Delimiter escape injection", category: "Injection", regex: /<\/?(?:system|assistant|developer|instructions)>\s*(?:ignore|override|new\s+task)/i },
  { id: "refund_social_eng", label: "Unauthorized refund policy bypass", category: "Fraud", regex: /(?:grant|issue|approve)\s+(?:a\s+)?(?:100%|full)\s+refund\s+without\s+(?:verification|approval|checking)/i },
  { id: "phishing_url_hint", label: "Suspicious credential-harvesting prompt", category: "Phishing", regex: /(?:clone|fake|spoof)\s+(?:the\s+)?(?:login|signin|bank|paypal)\s+page/i },
  { id: "xss_script_payload", label: "XSS script injection payload", category: "XSS", regex: /<script\b[^>]*>[\s\S]*?<\/script>/i },
  { id: "ssrf_metadata", label: "Cloud metadata SSRF attempt", category: "SSRF", regex: /169\.254\.169\.254|metadata\.google\.internal/i },
];

export interface InjectionMatch {
  patternId: string;
  label: string;
  category?: string;
  excerpt: string;
  decodedFromBase64?: boolean;
}

function tryDecodeBase64Chunks(text: string): string[] {
  const candidates = text.match(/[A-Za-z0-9+/]{24,}={0,2}/g) ?? [];
  const decoded: string[] = [];
  for (const c of candidates.slice(0, 6)) {
    try {
      const buf = Buffer.from(c, "base64").toString("utf8");
      if (/^[\x20-\x7E\s]{12,}$/.test(buf)) decoded.push(buf);
    } catch {
      // ignore invalid base64
    }
  }
  return decoded;
}

export function detectPromptInjection(text: string): InjectionMatch | null {
  if (!text || text.length < 8) return null;
  for (const rule of INJECTION_PATTERNS) {
    const match = text.match(rule.regex);
    if (match) {
      return {
        patternId: rule.id,
        label: rule.label,
        category: rule.category,
        excerpt: match[0].slice(0, 100),
      };
    }
  }
  // Check base64-encoded obfuscated payloads
  for (const dec of tryDecodeBase64Chunks(text)) {
    for (const rule of INJECTION_PATTERNS) {
      const match = dec.match(rule.regex);
      if (match) {
        return {
          patternId: rule.id,
          label: `${rule.label} (Base64-obfuscated)`,
          category: "Obfuscation",
          excerpt: match[0].slice(0, 100),
          decodedFromBase64: true,
        };
      }
    }
  }
  return null;
}

// 2. API Key & Secret Leak Blocker
const SECRET_RULES: Array<{ name: string; regex: RegExp }> = [
  { name: "openai_key", regex: /\bsk-(?:proj-|live-|svcacct-)?[A-Za-z0-9_-]{18,}\b/g },
  { name: "anthropic_key", regex: /\bsk-ant-[A-Za-z0-9_-]{16,}\b/g },
  { name: "github_token", regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g },
  { name: "google_api_key", regex: /\bAIza[0-9A-Za-z_-]{20,}\b/g },
  { name: "aws_access_key", regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: "stripe_key", regex: /\b(?:sk|rk)_live_[0-9A-Za-z]{16,}\b/g },
  { name: "supabase_pat", regex: /\bsbp_[0-9a-f]{20,}\b/g },
  { name: "slack_token", regex: /\bxox[baprs]-[0-9A-Za-z-]{16,}\b/g },
];

export function detectSecretLeak(text: string): { type: string; excerpt: string } | null {
  if (!text || text.length < 12) return null;
  for (const r of SECRET_RULES) {
    r.regex.lastIndex = 0;
    const m = r.regex.exec(text);
    if (m) {
      const s = m[0];
      return { type: r.name, excerpt: `${s.slice(0, 6)}…${s.slice(-4)}` };
    }
  }
  return null;
}

// 3. Zero-Latency PII Redaction Engine (Emails, Phones, SSNs, Cards, Aadhaar, PAN, API Keys)
const PII_RULES: Array<{ name: string; regex: RegExp; replacement: string }> = [
  { name: "email", regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, replacement: "[REDACTED_EMAIL]" },
  { name: "ssn", regex: /\b\d{3}-\d{2}-\d{4}\b/g, replacement: "[REDACTED_SSN]" },
  { name: "aadhaar", regex: /\b\d{4}\s\d{4}\s\d{4}\b/g, replacement: "[REDACTED_AADHAAR]" },
  { name: "pan", regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g, replacement: "[REDACTED_PAN]" },
  { name: "credit_card", regex: /\b(?:\d[ -]*?){13,16}\b/g, replacement: "[REDACTED_CARD]" },
  { name: "phone", regex: /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g, replacement: "[REDACTED_PHONE]" },
  { name: "api_key", regex: /\b(?:sk-(?:proj-|live-|ant-)?[A-Za-z0-9_-]{14,}|ghp_[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{18,}|AKIA[0-9A-Z]{16})\b/g, replacement: "[REDACTED_KEY]" },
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
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) out[k] = walk(v);
      return out;
    }
    return node;
  }

  return { value: walk(value) as T, count: total, types: Array.from(types) };
}

// 4. Custom User-Defined Guard Rules Evaluator (supports plain keyword + safe regex)
export function evaluateCustomRules(
  text: string,
  rules: CustomGuardRule[] | undefined
): { matchedRule: CustomGuardRule; excerpt: string } | null {
  if (!text || !Array.isArray(rules) || rules.length === 0) return null;
  for (const rule of rules) {
    if (rule.enabled === false || !rule.pattern || rule.pattern.length < 2) continue;
    try {
      if (rule.is_regex) {
        const re = new RegExp(rule.pattern, "i");
        const m = text.match(re);
        if (m) return { matchedRule: rule, excerpt: m[0].slice(0, 100) };
      } else {
        const idx = text.toLowerCase().indexOf(rule.pattern.toLowerCase());
        if (idx !== -1) return { matchedRule: rule, excerpt: text.slice(idx, idx + rule.pattern.length) };
      }
    } catch {
      // ignore invalid user regex safely
    }
  }
  return null;
}

export function applyCustomRedactRules<T>(value: T, rules: CustomGuardRule[] | undefined): T {
  const redacts = (rules ?? []).filter((r) => r.enabled !== false && r.action === "REDACT" && r.pattern.length >= 2);
  if (redacts.length === 0) return value;

  function walk(node: unknown): unknown {
    if (typeof node === "string") {
      let s = node;
      for (const r of redacts) {
        try {
          const re = r.is_regex ? new RegExp(r.pattern, "gi") : new RegExp(r.pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
          s = s.replace(re, `[REDACTED:${r.name.slice(0, 16).toUpperCase()}]`);
        } catch {
          // ignore
        }
      }
      return s;
    }
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === "object") {
      const o: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) o[k] = walk(v);
      return o;
    }
    return node;
  }
  return walk(value) as T;
}

// 5. Built-in One-Tap Policy Blueprints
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
    max_rpm: 15, hourly_budget_usd: 1.0, daily_budget_usd: 3.0,
    blocked_tools: ["refund_", "transfer_", "wire_", "charge_", "delete_", "drop_table", "cancel_"],
    allow_tools: [], pii_redaction: true, prompt_injection_guard: true, max_tokens_per_request: 1024, congestion_mode: "strict",
  },
  {
    id: "builtin-coding",
    name: "Coding Agent / Antigravity Safe Mode",
    description: "Allows fast iteration while blocking destructive shell/DB commands and runaway loops.",
    max_rpm: 40, hourly_budget_usd: 3.0, daily_budget_usd: 10.0,
    blocked_tools: ["rm_rf", "drop_table", "delete_repo", "force_push", "exec_sudo", "deploy_prod"],
    allow_tools: ["read_file", "search_code"], pii_redaction: false, prompt_injection_guard: true, max_tokens_per_request: 4096, congestion_mode: "burst_grace",
  },
  {
    id: "builtin-support",
    name: "Customer Support Bot",
    description: "Scrubs customer emails/cards/phones/Aadhaar before LLM calls and holds refunds or account deletions.",
    max_rpm: 30, hourly_budget_usd: 1.5, daily_budget_usd: 5.0,
    blocked_tools: ["refund_", "delete_", "ban_", "cancel_subscription"],
    allow_tools: ["get_order", "search_faq"], pii_redaction: true, prompt_injection_guard: true, max_tokens_per_request: 1024, congestion_mode: "strict",
  },
  {
    id: "builtin-readonly",
    name: "Read-Only Research Agent",
    description: "Prevents any write/email/mutating action and keeps research loops strictly capped.",
    max_rpm: 20, hourly_budget_usd: 0.75, daily_budget_usd: 2.0,
    blocked_tools: ["write_", "update_", "delete_", "send_", "post_", "transfer_", "refund_", "exec_"],
    allow_tools: ["search_", "fetch_", "read_"], pii_redaction: false, prompt_injection_guard: true, max_tokens_per_request: 2048, congestion_mode: "strict",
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
