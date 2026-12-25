# Security Policy

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for suspected security vulnerabilities, credential leaks, SSRF bypasses, or authorization defects.

Once this repository is public and GitHub Private Vulnerability Reporting is enabled:

1. Go to the **Security** tab of `https://github.com/ksraj20009/Agent`.
2. Click **Report a vulnerability** to open a private security advisory directly with the maintainer.
3. Include:
   - Affected file, endpoint, or protocol (`openai_chat`, `openai_responses`, `anthropic_messages`, `gemini_generate`, `mcp_tool_guard`, `rest_guard`, or dashboard/API).
   - Minimal reproduction steps using **synthetic** keys/data only (never attach real API keys or customer PII).
   - Expected vs. actual behavior and estimated impact.

We aim to acknowledge reports within **72 hours** and coordinate remediation before public disclosure.

## Supported Versions

| Version | Status |
| :--- | :--- |
| `main` / v6.x | Active — security fixes applied here |
| `< v6.0` | Unsupported |

## Security Architecture & Data Boundaries

- **BYOK Pass-Through (Zero Upstream Key Storage):** Upstream LLM provider API keys (`Authorization`, `x-api-key`, `x-goog-api-key`) are forwarded in memory to the configured provider and are not persisted in Postgres.
- **Deterministic Inline Checks:** Prompt injection scanning (14 built-in regex rules plus Base64 decoding up to 6 chunks), secret leak detection (8+ key patterns including OpenAI, Anthropic, GitHub, Google, AWS, Stripe, Supabase, and Slack formats), and 7 PII redaction categories run locally in TypeScript without sending payloads to a third-party scanner.
- **SSRF Controls:** Custom upstream endpoints and outbound alert webhooks validate target URLs to block private RFC1918 ranges, loopback addresses, IPv4-mapped IPv6 variants, and cloud metadata hosts (`169.254.169.254`, `metadata.google.internal`) in production.
- **Webhook Signing:** Alert webhooks support HMAC-SHA256 signatures via `X-AgentGate-Signature`.
- **Supabase Isolation:** Database access relies on Row Level Security (RLS) across 16 tables and server-side service-role access (`SUPABASE_SERVICE_ROLE_KEY`) for proxy preflight/event recording.

## Explicit Limitations & Operator Responsibilities

- **Credential Separation:** Never share an `ag_live_*` agent firewall key publicly or commit it to source control. Public trust/badge pages should only use dedicated non-secret public slugs (`is_public_trust` defaults to `false` on new configs).
- **Exact Cache Only:** Response caching uses SHA-256 exact match on normalized requests; it is not semantic caching and should not be enabled for user-specific secrets or regulated multi-tenant payloads.
- **Self-Hosting Secret Hygiene:** Always set `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` in your hosting platform's secret manager (Vercel, Railway, etc.). Never paste real project refs or publishable keys into committed docs or issues.
- **Rate Limiting & Auth:** The built-in Auth Firewall preflight applies in-memory rate limiting per serverless instance; operators deploying at scale should also enable Supabase Auth's built-in rate limits, email confirmation, and CAPTCHA (e.g., Cloudflare Turnstile free tier).
- **Streaming Tradeoff:** Real-time SSE token streams are inspected incrementally; for strict output blocking before any bytes leave the server, disable streaming for high-risk routes.
- **No Unaudited Warranty:** AgentGate is an open-stack defensive guardrail layer, not a substitute for provider spend limits, IAM least-privilege, or formal penetration testing.
