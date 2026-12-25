-- PENDING MANUAL APPLICATION IN SUPABASE SQL EDITOR
-- STATUS: NOT YET APPLIED — Review against your live Supabase schema before running.
-- Purpose (C1 Remediation):
--   1. Replace secret `ag_live_...` agent_key reuse on public /trust/[slug] & /api/badge/[slug]
--      pages with a separate non-secret random `public_slug`.
--   2. Change `public.agents.is_public_trust` default from `true` to `false`.
--   3. Replace `public.get_public_trust_page(text)` with a hardened `SECURITY DEFINER` function
--      using `SET search_path = ''` that refuses `ag_live_%` keys and returns only public fields.
--   4. Provide explicit `REVOKE EXECUTE ... FROM anon, public` statements + audit queries for
--      all internal/mutating RPCs (`proxy_*`, `rotate_agent_key`, `reset_agent_daily_spend`).

-- Step 1: Ensure pgcrypto is available and add non-secret `public_slug` column
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

ALTER TABLE public.agents
  ADD COLUMN IF NOT EXISTS public_slug text
  DEFAULT pg_catalog.encode(extensions.gen_random_bytes(12), 'hex');

UPDATE public.agents
SET public_slug = pg_catalog.encode(extensions.gen_random_bytes(12), 'hex')
WHERE public_slug IS NULL OR pg_catalog.btrim(public_slug) = '';

ALTER TABLE public.agents
  ALTER COLUMN public_slug SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'agents_public_slug_key'
      AND conrelid = 'public.agents'::regclass
  ) THEN
    ALTER TABLE public.agents ADD CONSTRAINT agents_public_slug_key UNIQUE (public_slug);
  END IF;
END $$;

ALTER TABLE public.agents
  DROP CONSTRAINT IF EXISTS agents_public_slug_format_check;

ALTER TABLE public.agents
  ADD CONSTRAINT agents_public_slug_format_check
  CHECK (public_slug ~ '^[a-z0-9][a-z0-9_-]{7,63}$' AND public_slug NOT LIKE 'ag_live_%');

-- Step 2: Default new agents to PRIVATE trust pages
ALTER TABLE public.agents
  ALTER COLUMN is_public_trust SET DEFAULT false;

-- OPTIONAL (recommended before going public — uncomment after notifying owners):
-- UPDATE public.agents SET is_public_trust = false WHERE is_public_trust = true;

-- Step 3: Replace `get_public_trust_page` so it accepts ONLY non-secret `public_slug`
-- NOTE: Because PostgreSQL matches functions by argument type `(text)`, creating this
-- function with `p_slug text` replaces the legacy `(p_agent_key text)` signature.
DROP FUNCTION IF EXISTS public.get_public_trust_page(text);

CREATE FUNCTION public.get_public_trust_page(p_slug text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_agent record;
  v_stats record;
BEGIN
  IF p_slug IS NULL
     OR p_slug LIKE 'ag_live_%'
     OR p_slug !~ '^[a-z0-9][a-z0-9_-]{7,63}$' THEN
    RETURN pg_catalog.jsonb_build_object('found', false);
  END IF;

  SELECT
    a.id,
    a.name,
    a.provider,
    a.default_model,
    a.kill_switch,
    a.trust_description,
    a.pii_redaction,
    a.prompt_injection_guard,
    a.secret_blocker,
    a.deny_by_default,
    a.response_cache_enabled,
    a.max_rpm,
    a.daily_budget_usd,
    a.estimated_saved_usd,
    a.created_at
  INTO v_agent
  FROM public.agents AS a
  WHERE a.public_slug = p_slug
    AND a.is_public_trust = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('found', false);
  END IF;

  SELECT
    COUNT(*)::bigint AS total_requests,
    COUNT(*) FILTER (WHERE rl.status IN ('BLOCKED', 'HELD_FOR_APPROVAL'))::bigint AS total_blocked,
    COUNT(*) FILTER (WHERE rl.status = 'CACHED')::bigint AS total_cached
  INTO v_stats
  FROM public.request_logs AS rl
  WHERE rl.agent_id = v_agent.id;

  -- Strictly public fields ONLY (never agent_key, user_id, upstream_base_url, fallback_base_url, webhooks, or custom_rules)
  RETURN pg_catalog.jsonb_build_object(
    'found', true,
    'agent_name', v_agent.name,
    'provider', v_agent.provider,
    'model', v_agent.default_model,
    'status', CASE WHEN v_agent.kill_switch THEN 'FROZEN' ELSE 'ACTIVE' END,
    'description', COALESCE(v_agent.trust_description, ''),
    'shields', pg_catalog.jsonb_build_object(
      'pii_redaction', COALESCE(v_agent.pii_redaction, false),
      'prompt_injection_guard', COALESCE(v_agent.prompt_injection_guard, true),
      'secret_blocker', COALESCE(v_agent.secret_blocker, true),
      'deny_by_default', COALESCE(v_agent.deny_by_default, false),
      'response_cache', COALESCE(v_agent.response_cache_enabled, false),
      'kill_switch_armed', true,
      'loop_cap_rpm', v_agent.max_rpm,
      'daily_cap_usd', v_agent.daily_budget_usd
    ),
    'total_requests', COALESCE(v_stats.total_requests, 0),
    'total_blocked', COALESCE(v_stats.total_blocked, 0),
    'total_cached', COALESCE(v_stats.total_cached, 0),
    'est_saved_usd', COALESCE(v_agent.estimated_saved_usd, 0),
    'created_at', v_agent.created_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_trust_page(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_trust_page(text) TO anon, authenticated, service_role;

-- Step 4: Revoke anonymous/public EXECUTE on internal & mutating RPCs
-- NOTE: Confirm exact argument lists in your live DB via the verification query below first!
-- Run these after confirming signatures so only `service_role` (or authenticated owners) can invoke them:
--
-- REVOKE EXECUTE ON FUNCTION public.proxy_preflight(text, text, jsonb, text, boolean) FROM anon, public;
-- REVOKE EXECUTE ON FUNCTION public.proxy_record_event(text, text, text, text, integer, integer, integer, integer, numeric, integer, jsonb, jsonb, text, text, text, text) FROM anon, public;
-- REVOKE EXECUTE ON FUNCTION public.proxy_cache_get(text, text) FROM anon, public;
-- REVOKE EXECUTE ON FUNCTION public.proxy_cache_set(text, text, text, jsonb, numeric, integer) FROM anon, public;
-- REVOKE EXECUTE ON FUNCTION public.rotate_agent_key(uuid) FROM anon, public;
-- REVOKE EXECUTE ON FUNCTION public.reset_agent_daily_spend(uuid) FROM anon, public;

-- Step 5: Verification queries (run in Supabase SQL Editor after applying)
-- 5a. Confirm function signatures and who holds EXECUTE:
SELECT
  p.proname,
  pg_catalog.pg_get_function_identity_arguments(p.oid) AS args,
  p.prosecdef AS is_security_definer,
  p.proconfig AS function_config,
  rp.grantee,
  rp.privilege_type
FROM pg_catalog.pg_proc p
JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
LEFT JOIN information_schema.routine_privileges rp
  ON rp.routine_schema = n.nspname AND rp.routine_name = p.proname
WHERE n.nspname = 'public'
  AND p.proname IN (
    'proxy_preflight',
    'proxy_record_event',
    'proxy_cache_get',
    'proxy_cache_set',
    'rotate_agent_key',
    'reset_agent_daily_spend',
    'get_public_global_stats',
    'get_public_trust_page'
  )
ORDER BY p.proname, rp.grantee;

-- 5b. Confirm `anon` has ZERO table privileges on sensitive public tables:
SELECT table_name, grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee IN ('anon', 'PUBLIC')
ORDER BY table_name, privilege_type;
