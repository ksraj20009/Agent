-- AgentWall v3 Migration Mirror (applied remotely via Supabase MCP as `agentwall_v3_context_and_reviews`)
-- Adds 4 RLS-enabled, Realtime-enabled tables with strict per-user isolation and zero anon privileges.

CREATE TABLE IF NOT EXISTS public.context_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_role text NOT NULL DEFAULT '',
  goals text NOT NULL DEFAULT '',
  tech_stack text NOT NULL DEFAULT '',
  brand_voice text NOT NULL DEFAULT '',
  constraints text NOT NULL DEFAULT 'Mobile-first, zero fake data, concise steps, $0 free-tier architecture',
  image_video_style text NOT NULL DEFAULT '',
  memory_notes jsonb NOT NULL DEFAULT '[]'::jsonb,
  auto_pii_scrub boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.prompt_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  intent text NOT NULL DEFAULT 'planning',
  target_platform text NOT NULL DEFAULT 'chatgpt',
  raw_prompt text NOT NULL,
  enhanced_prompt text NOT NULL,
  reply_excerpt text,
  extracted_insights jsonb NOT NULL DEFAULT '{}'::jsonb,
  next_suggested_prompt text,
  pii_redacted_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.goal_queues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  target_platform text NOT NULL DEFAULT 'chatgpt',
  steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'ACTIVE',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.code_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  language text NOT NULL DEFAULT 'typescript',
  score integer NOT NULL,
  grade text NOT NULL,
  findings_count integer NOT NULL DEFAULT 0,
  critical_count integer NOT NULL DEFAULT 0,
  findings jsonb NOT NULL DEFAULT '[]'::jsonb,
  summary text NOT NULL DEFAULT '',
  fix_prompt text NOT NULL DEFAULT '',
  code_snippet_preview text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prompt_history_user_created
  ON public.prompt_history (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_goal_queues_user_created
  ON public.goal_queues (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_code_reviews_user_created
  ON public.code_reviews (user_id, created_at DESC);

ALTER TABLE public.context_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prompt_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_queues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_reviews ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.context_profiles FROM anon;
REVOKE ALL ON public.prompt_history FROM anon;
REVOKE ALL ON public.goal_queues FROM anon;
REVOKE ALL ON public.code_reviews FROM anon;

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['context_profiles','prompt_history','goal_queues','code_reviews']
  LOOP
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id)', tbl || '_select_own', tbl);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id)', tbl || '_insert_own', tbl);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id)', tbl || '_update_own', tbl);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id)', tbl || '_delete_own', tbl);
  END LOOP;
END $$;
