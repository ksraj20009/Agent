export const SITE_NAME = "KillLatch";
export const SITE_SLUG = "killlatch";
export const SITE_TAGLINE = "Runtime Firewall & Kill-Switch for AI Agents";
export const SITE_DESCRIPTION =
  "Put a lightweight runtime firewall between your AI agents and LLM providers. Instant kill switch, budget caps, inline PII redaction, secret leak blocking, exact response caching, and MCP guardrails.";
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://killlatch.vercel.app"
).replace(/\/+$/, "");
export const REPO_URL = "https://github.com/ksraj20009/Agent";
export const PROTECTED_BY_HEADER = "KillLatch-Firewall";
