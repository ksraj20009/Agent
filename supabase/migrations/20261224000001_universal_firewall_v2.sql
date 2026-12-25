-- Mirror of applied Supabase migration: universal_firewall_v2
-- Project: agentgate (<YOUR_SUPABASE_PROJECT_REF>)
-- Features: 14 LLM providers, hourly burn-rate congestion caps, custom pricing overrides,
--           allowlist tools, PII redaction, prompt injection guard, alert_webhooks,
--           policy_templates, immutable audit_events, protocol tracking, RLS on all 10 tables.
-- (Applied directly via Supabase MCP apply_migration; run against a fresh DB after 20261224000000_agentgate_schema.sql.)

ALTER TABLE public.agents DROP CONSTRAINT IF EXISTS agents_provider_check;
ALTER TABLE public.agents ADD CONSTRAINT agents_provider_check CHECK (
  provider IN (
    'openai', 'anthropic', 'gemini', 'openrouter', 'groq', 'deepseek',
    'mistral', 'xai', 'together', 'fireworks', 'perplexity', 'cerebras',
    'cohere', 'custom'
  )
);

ALTER TABLE public.agents
  ADD COLUMN IF NOT EXISTS hourly_budget_usd numeric(12,6) NOT NULL DEFAULT 2.000000,
  ADD COLUMN IF NOT EXISTS custom_input_price_per_1m numeric(12,4),
  ADD COLUMN IF NOT EXISTS custom_output_price_per_1m numeric(12,4),
  ADD COLUMN IF NOT EXISTS allow_tools text[] NOT NULL DEFAULT ARRAY[]::text[],
  ADD COLUMN IF NOT EXISTS pii_redaction boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS prompt_injection_guard boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS max_tokens_per_request integer,
  ADD COLUMN IF NOT EXISTS congestion_mode text NOT NULL DEFAULT 'strict',
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT ARRAY[]::text[];

ALTER TABLE public.request_logs
  ADD COLUMN IF NOT EXISTS protocol text NOT NULL DEFAULT 'openai_chat';
ALTER TABLE public.pending_approvals
  ADD COLUMN IF NOT EXISTS protocol text NOT NULL DEFAULT 'openai_chat';
