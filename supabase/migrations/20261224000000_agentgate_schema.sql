-- Mirror of applied Supabase migration: agentgate_initial_schema
-- Project: agentgate (<YOUR_SUPABASE_PROJECT_REF>)

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE TABLE public.workspace_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  master_kill_switch boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

CREATE TABLE public.agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agent_key text NOT NULL UNIQUE DEFAULT ('ag_live_' || pg_catalog.encode(extensions.gen_random_bytes(16), 'hex')),
  name text NOT NULL CHECK (pg_catalog.char_length(pg_catalog.btrim(name)) BETWEEN 1 AND 80),
  description text NOT NULL DEFAULT '' CHECK (pg_catalog.char_length(description) <= 400),
  provider text NOT NULL DEFAULT 'openai' CHECK (provider IN ('openai', 'openrouter', 'groq', 'deepseek', 'custom')),
  upstream_base_url text CHECK (upstream_base_url IS NULL OR pg_catalog.char_length(upstream_base_url) <= 500),
  default_model text NOT NULL DEFAULT 'gpt-4o-mini' CHECK (pg_catalog.char_length(pg_catalog.btrim(default_model)) BETWEEN 1 AND 120),
  kill_switch boolean NOT NULL DEFAULT false,
  max_rpm integer NOT NULL DEFAULT 30 CHECK (max_rpm BETWEEN 1 AND 1000),
  daily_budget_usd numeric(12,6) NOT NULL DEFAULT 5.000000 CHECK (daily_budget_usd >= 0 AND daily_budget_usd <= 100000),
  blocked_tools text[] NOT NULL DEFAULT ARRAY['delete_', 'refund_', 'transfer_', 'drop_table']::text[],
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

CREATE INDEX idx_agents_user_created ON public.agents (user_id, created_at DESC);

CREATE TABLE public.agent_daily_spend (
  agent_id uuid NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  spend_date date NOT NULL DEFAULT (pg_catalog.now() AT TIME ZONE 'utc')::date,
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  blocked_count integer NOT NULL DEFAULT 0 CHECK (blocked_count >= 0),
  total_tokens bigint NOT NULL DEFAULT 0 CHECK (total_tokens >= 0),
  total_cost_usd numeric(14,8) NOT NULL DEFAULT 0 CHECK (total_cost_usd >= 0),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  PRIMARY KEY (agent_id, spend_date)
);

CREATE INDEX idx_agent_daily_spend_user_date ON public.agent_daily_spend (user_id, spend_date DESC);

CREATE TABLE public.agent_rate_windows (
  agent_id uuid NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  window_minute timestamptz NOT NULL,
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  PRIMARY KEY (agent_id, window_minute)
);

CREATE INDEX idx_agent_rate_windows_user_minute ON public.agent_rate_windows (user_id, window_minute DESC);

CREATE TABLE public.request_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agent_id uuid NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
  agent_key text NOT NULL,
  agent_name text NOT NULL,
  model text NOT NULL,
  provider text NOT NULL,
  status text NOT NULL CHECK (status IN ('ALLOWED', 'BLOCKED', 'HELD_FOR_APPROVAL', 'UPSTREAM_ERROR')),
  rule_code text,
  http_status integer NOT NULL CHECK (http_status BETWEEN 100 AND 599),
  prompt_tokens integer NOT NULL DEFAULT 0 CHECK (prompt_tokens >= 0),
  completion_tokens integer NOT NULL DEFAULT 0 CHECK (completion_tokens >= 0),
  total_tokens integer NOT NULL DEFAULT 0 CHECK (total_tokens >= 0),
  estimated_cost_usd numeric(14,8) NOT NULL DEFAULT 0 CHECK (estimated_cost_usd >= 0),
  latency_ms integer NOT NULL DEFAULT 0 CHECK (latency_ms >= 0),
  request_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  response_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

CREATE INDEX idx_request_logs_user_created ON public.request_logs (user_id, created_at DESC);
CREATE INDEX idx_request_logs_agent_created ON public.request_logs (agent_id, created_at DESC);
CREATE INDEX idx_request_logs_user_status ON public.request_logs (user_id, status);

CREATE TABLE public.pending_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agent_id uuid NOT NULL REFERENCES public.agents(id) ON DELETE CASCADE,
  request_log_id uuid REFERENCES public.request_logs(id) ON DELETE SET NULL,
  agent_key text NOT NULL,
  agent_name text NOT NULL,
  matched_rule text NOT NULL,
  direction text NOT NULL CHECK (direction IN ('incoming', 'outgoing')),
  tool_name text,
  model text NOT NULL,
  payload_preview jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  decided_at timestamptz,
  decision_note text CHECK (decision_note IS NULL OR pg_catalog.char_length(decision_note) <= 500),
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now()
);

CREATE INDEX idx_pending_approvals_user_status ON public.pending_approvals (user_id, status, created_at DESC);
CREATE INDEX idx_pending_approvals_agent_created ON public.pending_approvals (agent_id, created_at DESC);
CREATE INDEX idx_pending_approvals_request_log_id ON public.pending_approvals (request_log_id);

ALTER TABLE public.workspace_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_daily_spend ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_rate_windows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.request_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pending_approvals ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.workspace_settings, public.agents, public.agent_daily_spend, public.agent_rate_windows, public.request_logs, public.pending_approvals FROM anon;
REVOKE ALL ON TABLE public.agent_daily_spend, public.agent_rate_windows, public.request_logs, public.pending_approvals FROM authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.workspace_settings, public.agents TO authenticated;
GRANT SELECT ON TABLE public.agent_daily_spend, public.agent_rate_windows, public.request_logs TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.pending_approvals TO authenticated;

CREATE POLICY "workspace_settings_select_own" ON public.workspace_settings FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "workspace_settings_insert_own" ON public.workspace_settings FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "workspace_settings_update_own" ON public.workspace_settings FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "workspace_settings_delete_own" ON public.workspace_settings FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "agents_select_own" ON public.agents FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "agents_insert_own" ON public.agents FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "agents_update_own" ON public.agents FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "agents_delete_own" ON public.agents FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "agent_daily_spend_select_own" ON public.agent_daily_spend FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "agent_rate_windows_select_own" ON public.agent_rate_windows FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "request_logs_select_own" ON public.request_logs FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "pending_approvals_select_own" ON public.pending_approvals FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "pending_approvals_update_own" ON public.pending_approvals FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
