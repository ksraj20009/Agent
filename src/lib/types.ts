export type ProviderId = "openai" | "openrouter" | "groq" | "deepseek" | "custom";

export type LogStatus = "ALLOWED" | "BLOCKED" | "HELD_FOR_APPROVAL" | "UPSTREAM_ERROR";

export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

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
  kill_switch: boolean;
  max_rpm: number;
  daily_budget_usd: number;
  blocked_tools: string[];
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

export interface AgentWithSpend extends Agent {
  today_spend_usd: number;
  today_requests: number;
  today_blocked: number;
  today_tokens: number;
}

export interface RequestLog {
  id: string;
  user_id: string;
  agent_id: string;
  agent_key: string;
  agent_name: string;
  model: string;
  provider: ProviderId;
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

export interface ProxyPreflightResult {
  allowed: boolean;
  http_status?: number;
  code?: string;
  message?: string;
  kill_scope?: "MASTER" | "AGENT";
  agent_name?: string;
  provider?: ProviderId;
  upstream_base_url?: string | null;
  default_model?: string;
  blocked_tools?: string[];
  max_rpm?: number;
  rpm_used?: number;
  retry_after_seconds?: number;
  daily_budget_usd?: number;
  current_spend_usd?: number;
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
