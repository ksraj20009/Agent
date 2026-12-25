# Contributing to AgentGate

Thank you for helping keep AgentGate fast, honest, and free ($0 core stack).

> **Note on Project Visibility:** If you are reviewing this repository before public launch, external pull requests and issue threads open once `ksraj20009/Agent` flips to public after the pre-go-public security checklist is completed.

## Ground Rules

1. **No paid dependencies:** Core features must work on $0 open-source or generous free-tier stacks (Next.js, Zod, Supabase free tier, Vercel/Railway Hobby, pure Node.js).
2. **Real logic, zero hype:** Do not commit mocked telemetry pretending to be live data, unverified latency benchmarks, or exaggerated marketing claims. Label any simulated demo mode explicitly.
3. **Zero real secrets in PRs or fixtures:** Always use obviously synthetic test tokens (e.g., `ag_live_YOUR_AGENT_KEY`, `sk-test-...`, `example.com`). Never include real Supabase project refs, keys, or customer PII.
4. **Minimal, focused changes:** Keep pull requests scoped to one bug fix, provider preset, shield rule, tool, or documentation improvement.

## Local Development Setup

Prerequisites: Node.js `>= 20` (tested on Node `22`), npm.

```bash
npm install
cp .env.example .env.local
# Fill placeholder values with your own local/dev Supabase project credentials
npm run dev
```

Open `http://localhost:3000`. Note that the 8 client-side utilities under `/tools` (and CodeWall's local review) do not require signing in to Supabase.

## Verification Checks

Run these before opening a pull request:

```bash
npm run lint
npx tsc --noEmit
npm run test:security
npm run build
```

- `npm run test:security` runs the standalone hardening suite (`scripts/test-security-hardening.mjs`) with zero database or API keys required.
- If your PR touches `src/lib/security-shields.ts`, `src/lib/providers.ts`, `src/lib/webhooks.ts`, `src/lib/universal-proxy.ts`, or `src/app/api/v1/**`, add regression test cases covering both the happy path and the attack/edge case.

## Common Contribution Areas

- **Add an LLM Provider Preset:** Update `src/lib/providers.ts` and `src/lib/types.ts` (`ProviderId`), document the key prefix in docs, and add a focused guide under `/protect/[slug]` with unique code examples (avoid thin duplicate pages).
- **Add Detection or Redaction Rules:** Update `src/lib/security-shields.ts` with non-backtracking (ReDoS-safe) regexes, accurate category labels, and update rule counts consistently in docs/UI.
- **Improve Free Tools (`/tools`):** Keep utilities browser-local whenever possible so developers can use them with zero sign-in and zero API key submission.
- **Documentation & Integrations:** Update `README.md`, `MCP.md`, `public/llms.txt`, and `docs/` when adding endpoints, error codes, or CLI flags.

## Reporting Security Bugs

Never report vulnerabilities in public issues or PRs. Follow [SECURITY.md](./SECURITY.md).

## License

By contributing, you agree that your contributions will be licensed under the repository's [MIT License](./LICENSE) (subject to final maintainer confirmation prior to public release).
