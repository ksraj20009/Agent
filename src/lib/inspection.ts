const SECRET_PATTERNS: RegExp[] = [
  /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
  /\bsk-(?:proj-|or-v1-|live-|test-)?[A-Za-z0-9_-]{16,}\b/g,
  /\bgsk_[A-Za-z0-9_-]{16,}\b/g,
  /\bsb_(?:secret|publishable)_[A-Za-z0-9_-]{12,}\b/g,
  /\bAIza[0-9A-Za-z_-]{20,}\b/g,
];

export function redactSecrets(input: string): string {
  let output = input;
  for (const pattern of SECRET_PATTERNS) {
    output = output.replace(pattern, "[REDACTED_KEY]");
  }
  return output;
}

export function truncateSafe(input: string, maxLen = 400): string {
  const clean = redactSecrets(input);
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen)}…`;
}

export interface InspectionMatch {
  matchedRule: string;
  direction: "incoming" | "outgoing";
  toolName: string | null;
  reason: string;
}

function normalizeRules(rules: string[]): string[] {
  return rules
    .map((r) => r.trim().toLowerCase())
    .filter((r) => r.length >= 2);
}

function findMatchingRule(text: string, rules: string[]): string | null {
  if (!text) return null;
  const hay = text.toLowerCase();
  for (const rule of rules) {
    if (hay.includes(rule)) {
      return rule;
    }
  }
  return null;
}

function extractMessageContent(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) {
          const text = (part as { text?: unknown }).text;
          return typeof text === "string" ? text : "";
        }
        return "";
      })
      .join(" ");
  }
  return "";
}

export function inspectIncomingPayload(
  body: Record<string, unknown>,
  rawBlockedTools: string[]
): InspectionMatch | null {
  const rules = normalizeRules(rawBlockedTools);
  if (rules.length === 0) return null;

  // 1. Check forced tool_choice
  const toolChoice = body.tool_choice;
  if (toolChoice && typeof toolChoice === "object") {
    const fn = (toolChoice as { function?: { name?: unknown } }).function;
    if (fn && typeof fn.name === "string") {
      const rule = findMatchingRule(fn.name, rules);
      if (rule) {
        return {
          matchedRule: rule,
          direction: "incoming",
          toolName: fn.name,
          reason: `Forced tool_choice "${fn.name}" matched blocked rule "${rule}".`,
        };
      }
    }
  }

  // 2. Check messages (tool_calls, function_call, content)
  const messages = Array.isArray(body.messages) ? body.messages : [];
  for (const msg of messages) {
    if (!msg || typeof msg !== "object") continue;
    const m = msg as {
      role?: unknown;
      name?: unknown;
      content?: unknown;
      tool_calls?: unknown;
      function_call?: unknown;
    };

    if (typeof m.name === "string") {
      const rule = findMatchingRule(m.name, rules);
      if (rule) {
        return {
          matchedRule: rule,
          direction: "incoming",
          toolName: m.name,
          reason: `Message tool name "${m.name}" matched blocked rule "${rule}".`,
        };
      }
    }

    if (Array.isArray(m.tool_calls)) {
      for (const tc of m.tool_calls) {
        if (!tc || typeof tc !== "object") continue;
        const fn = (tc as { function?: { name?: unknown; arguments?: unknown } }).function;
        if (fn && typeof fn.name === "string") {
          const rule = findMatchingRule(fn.name, rules);
          if (rule) {
            return {
              matchedRule: rule,
              direction: "incoming",
              toolName: fn.name,
              reason: `Incoming tool call "${fn.name}" matched blocked rule "${rule}".`,
            };
          }
        }
        if (fn && typeof fn.arguments === "string") {
          const rule = findMatchingRule(fn.arguments, rules);
          if (rule) {
            return {
              matchedRule: rule,
              direction: "incoming",
              toolName: typeof fn.name === "string" ? fn.name : null,
              reason: `Incoming tool call arguments matched blocked keyword "${rule}".`,
            };
          }
        }
      }
    }

    if (m.function_call && typeof m.function_call === "object") {
      const fc = m.function_call as { name?: unknown; arguments?: unknown };
      if (typeof fc.name === "string") {
        const rule = findMatchingRule(fc.name, rules);
        if (rule) {
          return {
            matchedRule: rule,
            direction: "incoming",
            toolName: fc.name,
            reason: `Incoming function_call "${fc.name}" matched blocked rule "${rule}".`,
          };
        }
      }
      if (typeof fc.arguments === "string") {
        const rule = findMatchingRule(fc.arguments, rules);
        if (rule) {
          return {
            matchedRule: rule,
            direction: "incoming",
            toolName: typeof fc.name === "string" ? fc.name : null,
            reason: `Incoming function_call arguments matched blocked keyword "${rule}".`,
          };
        }
      }
    }

    const contentText = extractMessageContent(m.content);
    const contentRule = findMatchingRule(contentText, rules);
    if (contentRule) {
      return {
        matchedRule: contentRule,
        direction: "incoming",
        toolName: extractToolNameCandidate(contentText, contentRule),
        reason: `Message content (${String(m.role ?? "unknown")}) matched blocked keyword "${contentRule}".`,
      };
    }
  }

  return null;
}

export function inspectOutgoingPayload(
  responseJson: Record<string, unknown>,
  rawBlockedTools: string[]
): InspectionMatch | null {
  const rules = normalizeRules(rawBlockedTools);
  if (rules.length === 0) return null;

  const choices = Array.isArray(responseJson.choices) ? responseJson.choices : [];
  for (const choice of choices) {
    if (!choice || typeof choice !== "object") continue;
    const msg = (choice as { message?: Record<string, unknown> }).message;
    if (!msg || typeof msg !== "object") continue;

    if (Array.isArray(msg.tool_calls)) {
      for (const tc of msg.tool_calls) {
        if (!tc || typeof tc !== "object") continue;
        const fn = (tc as { function?: { name?: unknown; arguments?: unknown } }).function;
        if (fn && typeof fn.name === "string") {
          const rule = findMatchingRule(fn.name, rules);
          if (rule) {
            return {
              matchedRule: rule,
              direction: "outgoing",
              toolName: fn.name,
              reason: `Upstream LLM attempted blocked tool call "${fn.name}" (rule "${rule}").`,
            };
          }
        }
        if (fn && typeof fn.arguments === "string") {
          const rule = findMatchingRule(fn.arguments, rules);
          if (rule) {
            return {
              matchedRule: rule,
              direction: "outgoing",
              toolName: typeof fn.name === "string" ? fn.name : null,
              reason: `Upstream tool arguments matched blocked keyword "${rule}".`,
            };
          }
        }
      }
    }

    if (msg.function_call && typeof msg.function_call === "object") {
      const fc = msg.function_call as { name?: unknown };
      if (typeof fc.name === "string") {
        const rule = findMatchingRule(fc.name, rules);
        if (rule) {
          return {
            matchedRule: rule,
            direction: "outgoing",
            toolName: fc.name,
            reason: `Upstream LLM attempted blocked function_call "${fc.name}" (rule "${rule}").`,
          };
        }
      }
    }

    const contentText = extractMessageContent(msg.content);
    const contentRule = findMatchingRule(contentText, rules);
    if (contentRule) {
      return {
        matchedRule: contentRule,
        direction: "outgoing",
        toolName: extractToolNameCandidate(contentText, contentRule),
        reason: `Upstream LLM output matched blocked keyword "${contentRule}".`,
      };
    }
  }

  return null;
}

function extractToolNameCandidate(text: string, rule: string): string | null {
  const escaped = rule.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = text.match(new RegExp(`([a-zA-Z0-9_]*${escaped}[a-zA-Z0-9_]*)`, "i"));
  return match ? match[1].slice(0, 80) : null;
}

export function buildRequestSummary(
  body: Record<string, unknown>,
  rawBlockedMatch?: InspectionMatch | null
): Record<string, unknown> {
  const messages = Array.isArray(body.messages) ? body.messages : [];
  const lastMsg = messages.length > 0 ? messages[messages.length - 1] : null;
  let lastPreview = "";
  let toolCallsPreview: string[] = [];

  if (lastMsg && typeof lastMsg === "object") {
    const m = lastMsg as { content?: unknown; tool_calls?: unknown };
    lastPreview = truncateSafe(extractMessageContent(m.content), 280);
    if (Array.isArray(m.tool_calls)) {
      toolCallsPreview = m.tool_calls
        .map((tc) => {
          if (!tc || typeof tc !== "object") return "";
          const fn = (tc as { function?: { name?: unknown; arguments?: unknown } }).function;
          if (!fn || typeof fn.name !== "string") return "";
          const args = typeof fn.arguments === "string" ? truncateSafe(fn.arguments, 120) : "";
          return args ? `${fn.name}(${args})` : fn.name;
        })
        .filter(Boolean)
        .slice(0, 5);
    }
  }

  // Gather any tool calls across earlier messages if last message has none
  if (toolCallsPreview.length === 0) {
    for (const msg of messages) {
      if (!msg || typeof msg !== "object") continue;
      const tcs = (msg as { tool_calls?: unknown }).tool_calls;
      if (!Array.isArray(tcs)) continue;
      for (const tc of tcs) {
        if (!tc || typeof tc !== "object") continue;
        const fn = (tc as { function?: { name?: unknown; arguments?: unknown } }).function;
        if (fn && typeof fn.name === "string") {
          const args = typeof fn.arguments === "string" ? truncateSafe(fn.arguments, 120) : "";
          toolCallsPreview.push(args ? `${fn.name}(${args})` : fn.name);
        }
      }
      if (toolCallsPreview.length >= 5) break;
    }
  }

  return {
    message_count: messages.length,
    stream: Boolean(body.stream),
    last_message_preview: lastPreview,
    tool_calls: toolCallsPreview.slice(0, 5),
    has_tools_schema: Array.isArray(body.tools) && body.tools.length > 0,
    ...(rawBlockedMatch
      ? {
          matched_rule: rawBlockedMatch.matchedRule,
          matched_direction: rawBlockedMatch.direction,
          matched_tool: rawBlockedMatch.toolName,
          reason: rawBlockedMatch.reason,
        }
      : {}),
  };
}

export function buildResponseSummary(responseJson: Record<string, unknown>): Record<string, unknown> {
  const choices = Array.isArray(responseJson.choices) ? responseJson.choices : [];
  const first = choices[0];
  let preview = "";
  let toolCalls: string[] = [];

  if (first && typeof first === "object") {
    const msg = (first as { message?: Record<string, unknown> }).message;
    if (msg && typeof msg === "object") {
      preview = truncateSafe(extractMessageContent(msg.content), 280);
      if (Array.isArray(msg.tool_calls)) {
        toolCalls = msg.tool_calls
          .map((tc) => {
            if (!tc || typeof tc !== "object") return "";
            const fn = (tc as { function?: { name?: unknown } }).function;
            return fn && typeof fn.name === "string" ? fn.name : "";
          })
          .filter(Boolean)
          .slice(0, 5);
      }
    }
  }

  return {
    preview,
    tool_calls: toolCalls,
    finish_reason:
      first && typeof first === "object" && "finish_reason" in first
        ? (first as { finish_reason?: unknown }).finish_reason
        : null,
  };
}

export function findBlockedKeywordInText(
  text: string,
  rawBlockedTools: string[]
): { rule: string; toolName: string | null } | null {
  const rules = normalizeRules(rawBlockedTools);
  const rule = findMatchingRule(text, rules);
  if (!rule) return null;
  return { rule, toolName: extractToolNameCandidate(text, rule) };
}
