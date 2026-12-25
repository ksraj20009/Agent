import { isToolAllowed } from "./security-shields";

const SECRET_PATTERNS: RegExp[] = [
  /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
  /\bsk-(?:proj-|or-v1-|ant-api\d+-|ant-|live-|test-|svcacct-)?[A-Za-z0-9_-]{14,}\b/g,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  /\bgsk_[A-Za-z0-9_-]{14,}\b/g,
  /\bxai-[A-Za-z0-9_-]{14,}\b/g,
  /\bsb_(?:secret|publishable)_[A-Za-z0-9_-]{12,}\b/g,
  /\bsbp_[0-9a-f]{20,}\b/g,
  /\bAIza[0-9A-Za-z_-]{20,}\b/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\bre_(?:[A-Za-z0-9]{8,}_)?[A-Za-z0-9]{20,}\b/g,
  /\bwhsec_[A-Za-z0-9_-]{16,}\b/gi,
  /\bxox[baprs]-[0-9A-Za-z-]{16,}\b/g,
  /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----[\s\S]*?(?:-----END (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|$)/g,
  /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|rediss|amqp):\/\/[^\s:@/]+:[^\s@/]+@[^\s/]+/gi,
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

function extractToolNameCandidate(text: string, rule: string): string | null {
  const escaped = rule.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = text.match(new RegExp(`([a-zA-Z0-9_]*${escaped}[a-zA-Z0-9_]*)`, "i"));
  return match ? match[1].slice(0, 80) : null;
}

/**
 * Extracts all plain user/system/input text from OpenAI Chat, OpenAI Responses,
 * Anthropic Messages, Gemini generateContent, MCP, or Guard payloads for prompt-injection checks.
 */
export function extractAllTextForShield(body: Record<string, unknown>): string {
  const chunks: string[] = [];

  if (typeof body.input === "string") chunks.push(body.input);
  if (Array.isArray(body.input)) {
    for (const item of body.input) {
      if (typeof item === "string") chunks.push(item);
      else if (item && typeof item === "object") {
        const c = (item as { content?: unknown }).content;
        chunks.push(extractMessageContent(c));
      }
    }
  }

  if (typeof body.system === "string") chunks.push(body.system);
  if (Array.isArray(body.system)) chunks.push(extractMessageContent(body.system));
  if (typeof body.instructions === "string") chunks.push(body.instructions);
  if (typeof body.prompt === "string") chunks.push(body.prompt);
  if (typeof body.content === "string") chunks.push(body.content);

  // OpenAI & Anthropic messages
  if (Array.isArray(body.messages)) {
    for (const msg of body.messages) {
      if (!msg || typeof msg !== "object") continue;
      chunks.push(extractMessageContent((msg as { content?: unknown }).content));
    }
  }

  // Google Gemini contents[]
  if (Array.isArray(body.contents)) {
    for (const entry of body.contents) {
      if (!entry || typeof entry !== "object") continue;
      const parts = (entry as { parts?: unknown }).parts;
      if (Array.isArray(parts)) {
        for (const p of parts) {
          if (p && typeof p === "object" && typeof (p as { text?: unknown }).text === "string") {
            chunks.push((p as { text: string }).text);
          }
        }
      }
    }
  }

  // MCP / REST guard arguments
  if (body.arguments && typeof body.arguments === "object") {
    chunks.push(JSON.stringify(body.arguments));
  }

  return chunks.filter(Boolean).join("\n");
}

/**
 * Checks a single tool invocation against allowlist & blocked prefixes.
 */
export function inspectToolInvocation(
  toolName: string,
  argsText: string,
  rawBlockedTools: string[],
  allowTools: string[] = [],
  direction: "incoming" | "outgoing" = "incoming",
  denyByDefault = false
): InspectionMatch | null {
  if (toolName && isToolAllowed(toolName, allowTools)) {
    return null;
  }

  if (denyByDefault && toolName) {
    return {
      matchedRule: "deny_by_default",
      direction,
      toolName,
      reason: `Deny-by-default active: tool "${toolName}" is not on the agent allow-list.`,
    };
  }

  const rules = normalizeRules(rawBlockedTools);
  if (rules.length === 0) return null;

  const nameRule = findMatchingRule(toolName, rules);
  if (nameRule) {
    return {
      matchedRule: nameRule,
      direction,
      toolName: toolName || null,
      reason: `Tool "${toolName}" matched blocked rule "${nameRule}".`,
    };
  }

  const argRule = findMatchingRule(argsText, rules);
  if (argRule) {
    return {
      matchedRule: argRule,
      direction,
      toolName: toolName || null,
      reason: `Tool arguments for "${toolName || "unknown"}" matched blocked keyword "${argRule}".`,
    };
  }

  return null;
}

export function inspectIncomingPayload(
  body: Record<string, unknown>,
  rawBlockedTools: string[],
  allowTools: string[] = [],
  denyByDefault = false
): InspectionMatch | null {
  const rules = normalizeRules(rawBlockedTools);
  if (rules.length === 0 && !denyByDefault) return null;

  // 1. OpenAI forced tool_choice
  const toolChoice = body.tool_choice;
  if (toolChoice && typeof toolChoice === "object") {
    const fn = (toolChoice as { function?: { name?: unknown }; name?: unknown }).function;
    const directName =
      typeof fn?.name === "string"
        ? fn.name
        : typeof (toolChoice as { name?: unknown }).name === "string"
        ? (toolChoice as { name: string }).name
        : "";
    if (directName) {
      const hit = inspectToolInvocation(directName, "", rules, allowTools, "incoming", denyByDefault);
      if (hit) return hit;
    }
  }

  // 2. OpenAI & Anthropic messages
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
      const hit = inspectToolInvocation(m.name, "", rules, allowTools, "incoming", denyByDefault);
      if (hit) return hit;
    }

    if (Array.isArray(m.tool_calls)) {
      for (const tc of m.tool_calls) {
        if (!tc || typeof tc !== "object") continue;
        const fn = (tc as { function?: { name?: unknown; arguments?: unknown } }).function;
        const hit = inspectToolInvocation(
          typeof fn?.name === "string" ? fn.name : "",
          typeof fn?.arguments === "string" ? fn.arguments : "",
          rules,
          allowTools,
          "incoming",
          denyByDefault
        );
        if (hit) return hit;
      }
    }

    if (m.function_call && typeof m.function_call === "object") {
      const fc = m.function_call as { name?: unknown; arguments?: unknown };
      const hit = inspectToolInvocation(
        typeof fc.name === "string" ? fc.name : "",
        typeof fc.arguments === "string" ? fc.arguments : "",
        rules,
        allowTools,
        "incoming",
          denyByDefault
      );
      if (hit) return hit;
    }

    // Anthropic tool_use blocks inside content array
    if (Array.isArray(m.content)) {
      for (const block of m.content) {
        if (!block || typeof block !== "object") continue;
        const b = block as { type?: unknown; name?: unknown; input?: unknown };
        if (b.type === "tool_use" && typeof b.name === "string") {
          const hit = inspectToolInvocation(
            b.name,
            b.input ? JSON.stringify(b.input) : "",
            rules,
            allowTools,
            "incoming",
          denyByDefault
          );
          if (hit) return hit;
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

  // 3. Gemini contents[].parts[].functionCall
  if (Array.isArray(body.contents)) {
    for (const entry of body.contents) {
      if (!entry || typeof entry !== "object") continue;
      const parts = (entry as { parts?: unknown }).parts;
      if (!Array.isArray(parts)) continue;
      for (const p of parts) {
        if (!p || typeof p !== "object") continue;
        const fc = (p as { functionCall?: { name?: unknown; args?: unknown } }).functionCall;
        if (fc && typeof fc.name === "string") {
          const hit = inspectToolInvocation(
            fc.name,
            fc.args ? JSON.stringify(fc.args) : "",
            rules,
            allowTools,
            "incoming",
          denyByDefault
          );
          if (hit) return hit;
        }
        const text = (p as { text?: unknown }).text;
        if (typeof text === "string") {
          const rule = findMatchingRule(text, rules);
          if (rule) {
            return {
              matchedRule: rule,
              direction: "incoming",
              toolName: extractToolNameCandidate(text, rule),
              reason: `Gemini prompt content matched blocked keyword "${rule}".`,
            };
          }
        }
      }
    }
  }

  // 4. OpenAI Responses API `input` string / array
  if (typeof body.input === "string") {
    const rule = findMatchingRule(body.input, rules);
    if (rule) {
      return {
        matchedRule: rule,
        direction: "incoming",
        toolName: extractToolNameCandidate(body.input, rule),
        reason: `Responses input matched blocked keyword "${rule}".`,
      };
    }
  } else if (Array.isArray(body.input)) {
    for (const item of body.input) {
      if (typeof item === "string") {
        const rule = findMatchingRule(item, rules);
        if (rule) {
          return {
            matchedRule: rule,
            direction: "incoming",
            toolName: extractToolNameCandidate(item, rule),
            reason: `Responses input matched blocked keyword "${rule}".`,
          };
        }
      } else if (item && typeof item === "object") {
        const obj = item as { type?: unknown; name?: unknown; arguments?: unknown; content?: unknown };
        if (obj.type === "function_call" && typeof obj.name === "string") {
          const hit = inspectToolInvocation(
            obj.name,
            typeof obj.arguments === "string" ? obj.arguments : "",
            rules,
            allowTools,
            "incoming",
          denyByDefault
          );
          if (hit) return hit;
        }
        const c = extractMessageContent(obj.content);
        const rule = findMatchingRule(c, rules);
        if (rule) {
          return {
            matchedRule: rule,
            direction: "incoming",
            toolName: extractToolNameCandidate(c, rule),
            reason: `Responses input matched blocked keyword "${rule}".`,
          };
        }
      }
    }
  }

  return null;
}

export function inspectOutgoingPayload(
  responseJson: Record<string, unknown>,
  rawBlockedTools: string[],
  allowTools: string[] = [],
  denyByDefault = false
): InspectionMatch | null {
  const rules = normalizeRules(rawBlockedTools);
  if (rules.length === 0 && !denyByDefault) return null;

  // 1. OpenAI Chat choices[]
  const choices = Array.isArray(responseJson.choices) ? responseJson.choices : [];
  for (const choice of choices) {
    if (!choice || typeof choice !== "object") continue;
    const msg = (choice as { message?: Record<string, unknown> }).message;
    if (!msg || typeof msg !== "object") continue;

    if (Array.isArray(msg.tool_calls)) {
      for (const tc of msg.tool_calls) {
        if (!tc || typeof tc !== "object") continue;
        const fn = (tc as { function?: { name?: unknown; arguments?: unknown } }).function;
        const hit = inspectToolInvocation(
          typeof fn?.name === "string" ? fn.name : "",
          typeof fn?.arguments === "string" ? fn.arguments : "",
          rules,
          allowTools,
          "outgoing",
          denyByDefault
        );
        if (hit) return hit;
      }
    }

    if (msg.function_call && typeof msg.function_call === "object") {
      const fc = msg.function_call as { name?: unknown; arguments?: unknown };
      const hit = inspectToolInvocation(
        typeof fc.name === "string" ? fc.name : "",
        typeof fc.arguments === "string" ? fc.arguments : "",
        rules,
        allowTools,
        "outgoing",
          denyByDefault
      );
      if (hit) return hit;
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

  // 2. Anthropic Messages content[] (tool_use & text)
  if (Array.isArray(responseJson.content)) {
    for (const block of responseJson.content) {
      if (!block || typeof block !== "object") continue;
      const b = block as { type?: unknown; name?: unknown; input?: unknown; text?: unknown };
      if (b.type === "tool_use" && typeof b.name === "string") {
        const hit = inspectToolInvocation(
          b.name,
          b.input ? JSON.stringify(b.input) : "",
          rules,
          allowTools,
          "outgoing",
          denyByDefault
        );
        if (hit) return hit;
      }
      if (b.type === "text" && typeof b.text === "string") {
        const rule = findMatchingRule(b.text, rules);
        if (rule) {
          return {
            matchedRule: rule,
            direction: "outgoing",
            toolName: extractToolNameCandidate(b.text, rule),
            reason: `Anthropic output matched blocked keyword "${rule}".`,
          };
        }
      }
    }
  }

  // 3. Google Gemini candidates[].content.parts[]
  if (Array.isArray(responseJson.candidates)) {
    for (const cand of responseJson.candidates) {
      if (!cand || typeof cand !== "object") continue;
      const parts = (cand as { content?: { parts?: unknown } }).content?.parts;
      if (!Array.isArray(parts)) continue;
      for (const p of parts) {
        if (!p || typeof p !== "object") continue;
        const fc = (p as { functionCall?: { name?: unknown; args?: unknown } }).functionCall;
        if (fc && typeof fc.name === "string") {
          const hit = inspectToolInvocation(
            fc.name,
            fc.args ? JSON.stringify(fc.args) : "",
            rules,
            allowTools,
            "outgoing",
          denyByDefault
          );
          if (hit) return hit;
        }
        const text = (p as { text?: unknown }).text;
        if (typeof text === "string") {
          const rule = findMatchingRule(text, rules);
          if (rule) {
            return {
              matchedRule: rule,
              direction: "outgoing",
              toolName: extractToolNameCandidate(text, rule),
              reason: `Gemini output matched blocked keyword "${rule}".`,
            };
          }
        }
      }
    }
  }

  // 4. OpenAI Responses API output[]
  if (Array.isArray(responseJson.output)) {
    for (const item of responseJson.output) {
      if (!item || typeof item !== "object") continue;
      const obj = item as { type?: unknown; name?: unknown; arguments?: unknown; content?: unknown };
      if (obj.type === "function_call" && typeof obj.name === "string") {
        const hit = inspectToolInvocation(
          obj.name,
          typeof obj.arguments === "string" ? obj.arguments : "",
          rules,
          allowTools,
          "outgoing",
          denyByDefault
        );
        if (hit) return hit;
      }
      const c = extractMessageContent(obj.content);
      const rule = findMatchingRule(c, rules);
      if (rule) {
        return {
          matchedRule: rule,
          direction: "outgoing",
          toolName: extractToolNameCandidate(c, rule),
          reason: `Responses output matched blocked keyword "${rule}".`,
        };
      }
    }
  }

  return null;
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

  if (!lastPreview) {
    lastPreview = truncateSafe(extractAllTextForShield(body), 280);
  }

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
  } else if (Array.isArray(responseJson.content)) {
    preview = truncateSafe(extractMessageContent(responseJson.content), 280);
  } else if (Array.isArray(responseJson.candidates)) {
    const parts = (responseJson.candidates[0] as { content?: { parts?: unknown } } | undefined)?.content?.parts;
    if (Array.isArray(parts)) {
      preview = truncateSafe(
        parts
          .map((p) => (p && typeof p === "object" && typeof (p as { text?: unknown }).text === "string" ? (p as { text: string }).text : ""))
          .join(" "),
        280
      );
    }
  } else if (typeof responseJson.output_text === "string") {
    preview = truncateSafe(responseJson.output_text, 280);
  }

  return {
    preview,
    tool_calls: toolCalls,
    finish_reason:
      first && typeof first === "object" && "finish_reason" in first
        ? (first as { finish_reason?: unknown }).finish_reason
        : responseJson.stop_reason ?? null,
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
