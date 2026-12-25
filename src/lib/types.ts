export type ProviderId =
  | "openai"
  | "anthropic"
  | "gemini"
  | "openrouter"
  | "groq"
  | "deepseek"
  | "mistral"
  | "xai"
  | "together"
  | "fireworks"
  | "perplexity"
  | "cerebras"
  | "cohere"
  | "custom";

export type ProtocolId =
  | "openai_chat"
  | "openai_responses"
  | "anthropic_messages"
  | "gemini_generate"
  | "mcp_tool_guard"
  | "rest_guard";

export type CongestionMode = "strict" | "burst_grace";
export type FailMode = "closed" | "open";
export type LogStatus = "ALLOWED" | "BLOCKED" | "HELD_FOR_APPROVAL" | "UPSTREAM_ERROR" | "CACHED";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";
export type WebhookFormat = "generic" | "slack" | "discord" | "telegram";

export interface CustomGuardRule {
  id: string;
  user_id?: string;
  agent_id?: string | null;
  name: string;
  pattern: string;
  action: "BLOCK" | "REDACT" | "HOLD";
  enabled: boolean;
  is_regex: boolean;
  created_at?: string;
}

export interface WorkspaceSettings {
  user_id: string;
  master_kill_switch: boolean;
  created_at: string;
  updated_at: string;
}

export interface Agent {
  id: string;
  user_id: string;
  agent_key: string;
  name: string;
  description: string;
  provider: ProviderId;
  upstream_base_url: string | null;
  default_model: string;
  fallback_provider?: ProviderId | null;
  fallback_model?: string | null;
  fallback_base_url?: string | null;
  fail_mode?: FailMode;
  kill_switch: boolean;
  max_rpm: number;
  hourly_budget_usd: number;
  daily_budget_usd: number;
  custom_input_price_per_1m: number | null;
  custom_output_price_per_1m: number | null;
  blocked_tools: string[];
  allow_tools: string[];
  pii_redaction: boolean;
  prompt_injection_guard: boolean;
  secret_blocker?: boolean;
  deny_by_default?: boolean;
  response_cache_enabled?: boolean;
  cache_ttl_seconds?: number;
  shadow_mode?: boolean;
  zero_log_mode?: boolean;
  system_prompt_prefix?: string;
  system_prompt_suffix?: string;
  downgrade_model?: string | null;
  is_public_trust?: boolean;
  trust_description?: string;
  estimated_saved_usd?: number;
  saved_cache_hits?: number;
  max_tokens_per_request: number | null;
  congestion_mode: CongestionMode;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface AgentDailySpend {
  agent_id: string;
  user_id: string;
  spend_date: string;
  request_count: number;
  blocked_count: number;
  total_tokens: number;
  total_cost_usd: number;
  updated_at: string;
}

export interface AgentHourlySpend {
  agent_id: string;
  user_id: string;
  window_hour: string;
  request_count: number;
  blocked_count: number;
  total_tokens: number;
  total_cost_usd: number;
  updated_at: string;
}

export interface AgentWithSpend extends Agent {
  today_spend_usd: number;
  today_requests: number;
  today_blocked: number;
  today_tokens: number;
  hourly_spend_usd: number;
}

export interface RequestLog {
  id: string;
  user_id: string;
  agent_id: string;
  agent_key: string;
  agent_name: string;
  model: string;
  provider: ProviderId;
  protocol: ProtocolId;
  status: LogStatus;
  rule_code: string | null;
  http_status: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  estimated_cost_usd: number;
  latency_ms: number;
  request_summary: Record<string, unknown>;
  response_summary: Record<string, unknown>;
  created_at: string;
}

export interface PendingApproval {
  id: string;
  user_id: string;
  agent_id: string;
  request_log_id: string | null;
  agent_key: string;
  agent_name: string;
  protocol: ProtocolId;
  matched_rule: string;
  direction: "incoming" | "outgoing";
  tool_name: string | null;
  model: string;
  payload_preview: Record<string, unknown>;
  status: ApprovalStatus;
  decided_at: string | null;
  decision_note: string | null;
  created_at: string;
}

export interface WebhookTarget {
  id: string;
  url: string;
  format: WebhookFormat;
  signing_secret: string;
  events: string[];
}

export interface AlertWebhook {
  id: string;
  user_id: string;
  name: string;
  url: string;
  format: WebhookFormat;
  signing_secret: string;
  events: string[];
  enabled: boolean;
  last_triggered_at: string | null;
  last_status: number | null;
  created_at: string;
  updated_at: string;
}

export interface PolicyTemplate {
  id: string;
  user_id: string;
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
  created_at: string;
  updated_at: string;
}

export interface AuditEvent {
  id: string;
  user_id: string;
  action: string;
  target_type: string;
  target_id: string | null;
  target_name: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface ProxyPreflightResult {
  allowed: boolean;
  http_status?: number;
  code?: string;
  message?: string;
  kill_scope?: "MASTER" | "AGENT";
  kill_switch?: boolean;
  master_kill_switch?: boolean;
  agent_name?: string;
  provider?: ProviderId;
  upstream_base_url?: string | null;
  default_model?: string;
  fallback_provider?: ProviderId | null;
  fallback_model?: string | null;
  fallback_base_url?: string | null;
  fail_mode?: FailMode;
  blocked_tools?: string[];
  allow_tools?: string[];
  pii_redaction?: boolean;
  prompt_injection_guard?: boolean;
  secret_blocker?: boolean;
  deny_by_default?: boolean;
  response_cache_enabled?: boolean;
  cache_ttl_seconds?: number;
  shadow_mode?: boolean;
  zero_log_mode?: boolean;
  system_prompt_prefix?: string;
  system_prompt_suffix?: string;
  downgrade_model?: string | null;
  max_tokens_per_request?: number | null;
  congestion_mode?: CongestionMode;
  custom_input_price_per_1m?: number | null;
  custom_output_price_per_1m?: number | null;
  max_rpm?: number;
  effective_max_rpm?: number;
  rpm_used?: number;
  rpm_remaining?: number;
  retry_after_seconds?: number;
  hourly_budget_usd?: number;
  hourly_spend_usd?: number;
  daily_budget_usd?: number;
  current_spend_usd?: number;
  estimated_saved_usd?: number;
  saved_cache_hits?: number;
  webhooks?: WebhookTarget[];
  custom_rules?: CustomGuardRule[];
}

export interface ProxyRecordResult {
  log_id?: string;
  approval_id?: string | null;
  current_spend_usd?: number;
  daily_budget_usd?: number;
  error?: string;
}

export const DEFAULT_BLOCKED_TOOLS = [
  "delete_",
  "refund_",
  "transfer_",
  "drop_table",
];

export const PROTOCOL_LABELS: Record<ProtocolId, string> = {
  openai_chat: "OpenAI Chat",
  openai_responses: "Responses API",
  anthropic_messages: "Anthropic",
  gemini_generate: "Gemini",
  mcp_tool_guard: "MCP / Antigravity",
  rest_guard: "REST Guard",
};

export const ALERT_EVENT_OPTIONS = [
  { id: "AGENTGATE_KILL_SWITCH_ACTIVE", label: "Kill Switch Halts (403)" },
  { id: "AGENTGATE_LOOP_DETECTED", label: "Loop / RPM Congestion (429)" },
  { id: "AGENTGATE_HOURLY_RATE_EXCEEDED", label: "Hourly Burn-Rate Spike (429)" },
  { id: "AGENTGATE_BUDGET_EXCEEDED", label: "Daily Budget Cap Hit (429)" },
  { id: "AGENTGATE_TOOL_HELD_FOR_APPROVAL", label: "High-Risk Tool Held (403)" },
  { id: "AGENTGATE_INJECTION_DETECTED", label: "Prompt Injection Blocked (403)" },
  { id: "AGENTGATE_SECRET_LEAK_BLOCKED", label: "API Key / Secret Leak Blocked (403)" },
] as const;
