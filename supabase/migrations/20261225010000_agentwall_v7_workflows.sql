-- AgentWall v7 Multi-Agent Workflows & Tasks Migration (applied remotely as `agentwall_v7_workflows`)
CREATE TABLE IF NOT EXISTS public.workflows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 600),
  mode text NOT NULL DEFAULT 'parallel' CHECK (mode IN ('parallel', 'sequential')),
  execution_kind text NOT NULL DEFAULT 'context_pilot' CHECK (execution_kind IN ('context_pilot', 'byok_live')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'running', 'completed', 'partial', 'blocked', 'failed')),
  last_run_at timestamptz,
  run_count integer NOT NULL DEFAULT 0,
  total_tokens integer NOT NULL DEFAULT 0,
  total_cost_usd numeric(14, 6) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workflow_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id uuid NOT NULL REFERENCES public.workflows(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agent_id uuid REFERENCES public.agents(id) ON DELETE SET NULL,
  agent_key text NOT NULL DEFAULT '',
  agent_name text NOT NULL DEFAULT 'Unassigned Agent',
  step_order integer NOT NULL DEFAULT 1 CHECK (step_order BETWEEN 1 AND 20),
  role_label text NOT NULL DEFAULT 'Agent' CHECK (char_length(role_label) <= 60),
  prompt text NOT NULL DEFAULT '' CHECK (char_length(prompt) <= 12000),
  input_from_task_id uuid REFERENCES public.workflow_tasks(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'allowed', 'blocked', 'held', 'completed', 'failed')),
  output_text text NOT NULL DEFAULT '',
  firewall_status text NOT NULL DEFAULT 'PENDING' CHECK (firewall_status IN ('PENDING', 'ALLOWED', 'BLOCKED', 'HELD', 'REDACTED')),
  rule_triggered text,
  tokens_used integer NOT NULL DEFAULT 0,
  cost_usd numeric(14, 6) NOT NULL DEFAULT 0,
  latency_ms integer NOT NULL DEFAULT 0,
  model_used text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_workflows_user_created ON public.workflows (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_workflow_tasks_user_created ON public.workflow_tasks (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_workflow_tasks_workflow_step ON public.workflow_tasks (workflow_id, step_order ASC);
CREATE INDEX IF NOT EXISTS idx_workflow_tasks_agent_id ON public.workflow_tasks (agent_id);
CREATE INDEX IF NOT EXISTS idx_workflow_tasks_input_from ON public.workflow_tasks (input_from_task_id);

ALTER TABLE public.workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own workflows" ON public.workflows;
CREATE POLICY "Users manage own workflows"
  ON public.workflows
  FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users manage own workflow tasks" ON public.workflow_tasks;
CREATE POLICY "Users manage own workflow tasks"
  ON public.workflow_tasks
  FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

REVOKE ALL ON public.workflows FROM anon;
REVOKE ALL ON public.workflow_tasks FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workflows TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.workflow_tasks TO authenticated;

CREATE OR REPLACE FUNCTION public.touch_workflows_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_workflows_updated_at ON public.workflows;
CREATE TRIGGER trg_workflows_updated_at
  BEFORE UPDATE ON public.workflows
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_workflows_updated_at();
