## Summary

<!-- Describe what this PR changes and why in 1–3 concise sentences. -->

## Type of Change

- [ ] Bug fix
- [ ] Security hardening
- [ ] Feature / Provider preset / Shield rule
- [ ] SEO / Docs / Brand hygiene
- [ ] Workflow / Automation (`.github/`)

## Verification

- [ ] `npm run lint` passes
- [ ] `npx tsc --noEmit` passes
- [ ] `npm run test:security` passes (pure Node, no DB/keys required)
- [ ] `npm run build` passes (or N/A for docs-only PR)

## Safety & Honesty Checklist

- [ ] No real API keys, `ag_live_*` tokens, Supabase project refs, or publishable keys committed.
- [ ] No `.agents/` metadata files staged or committed.
- [ ] No paid dependencies or external tracking bloat added ($0 stack preserved).
- [ ] Product claims and copy match verified source behavior (any simulated demos are clearly labeled).
- [ ] If touching shields, proxy, SSRF, webhooks, or auth routes: added regression coverage.
