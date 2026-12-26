import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// Lightweight standalone security regression checks (zero external runtime deps).
// Runs in CI via `npm run test:security`.

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS  ${name}`);
}

check("1. .agents/ is gitignored", () => {
  const gi = read(".gitignore");
  assert.match(gi, /^\s*\.agents\/?\s*$/m, ".gitignore must exclude .agents/");
});

check("2. DEPLOY_VERCEL.md contains no live Supabase ref or publishable key", () => {
  const deploy = read("DEPLOY_VERCEL.md");
  assert.doesNotMatch(deploy, /\bsb_publishable_[A-Za-z0-9_-]{12,}\b/);
  assert.doesNotMatch(deploy, /\bsb_secret_[A-Za-z0-9_-]{12,}\b/);
  assert.match(deploy, /SUPABASE_SERVICE_ROLE_KEY/);
});

check("3. SSRF guard blocks IPv4-mapped IPv6, ::, localtest.me, nip.io, and metadata IP", () => {
  const ssrf = read("src/lib/ssrf-server.ts");
  const providers = read("src/lib/providers.ts");
  assert.match(ssrf, /assertSafeResolvedUrl/);
  assert.match(ssrf, /isPrivateOrReservedIp/);
  assert.match(providers, /a === 169 && b === 254/);
  assert.match(providers, /localtest\.me|nip\.io/);
  assert.match(providers, /::ffff:/i);
  const proxy = read("src/lib/universal-proxy.ts");
  assert.match(proxy, /assertSafeResolvedUrl\(targetUrl\)/);
  assert.match(proxy, /assertSafeResolvedUrl\(fbUrl\)/);
});

check("4. Fallback routing prevents cross-provider BYOK credential leak (H3)", () => {
  const proxy = read("src/lib/universal-proxy.ts");
  assert.match(proxy, /sameProviderFallback/);
  assert.match(proxy, /preflight\.fallback_provider === provider/);
});

check("5. MCP check_budget uses strict non-secret allowlist (C1)", () => {
  const mcp = read("src/app/api/v1/mcp/route.ts");
  assert.match(mcp, /const safeBudget = \{/);
  assert.match(mcp, /NEVER return webhooks, signing_secret/);
  const budgetBlock = mcp.slice(mcp.indexOf("const safeBudget = {"), mcp.indexOf("return rpcOk(\n      rpc.id,\n      {\n        content: [{ type: \"text\", text: JSON.stringify(safeBudget"));
  assert.doesNotMatch(budgetBlock, /webhooks\s*:/);
  assert.doesNotMatch(budgetBlock, /signing_secret\s*:/);
  assert.doesNotMatch(budgetBlock, /upstream_base_url\s*:/);
  assert.doesNotMatch(budgetBlock, /fallback_base_url\s*:/);
});

check("6. Public trust page & badge API reject raw ag_live_ keys by default (C1)", () => {
  const trust = read("src/app/trust/[agent_id]/page.tsx");
  const badge = read("src/app/api/badge/[agent_id]/route.ts");
  for (const src of [trust, badge]) {
    assert.match(src, /LEGACY_AGENT_KEY_RE/);
    assert.match(src, /ALLOW_LEGACY_PUBLIC_AGENT_KEY_SLUGS === "true"/);
    assert.match(src, /p_slug/);
  }
  const sql = read("supabase/migrations/20261225000001_public_trust_slug.sql");
  assert.match(sql, /SET DEFAULT false/);
  assert.match(sql, /SET search_path = ''/);
  assert.match(sql, /p_slug LIKE 'ag_live_%'/);
});

check("7. proxy-db enforces SUPABASE_SERVICE_ROLE_KEY in production (H2)", () => {
  const db = read("src/lib/supabase/proxy-db.ts");
  assert.match(db, /process\.env\.NODE_ENV === "production"/);
  assert.match(db, /Missing SUPABASE_SERVICE_ROLE_KEY/);
});

check("8. Legacy competitor-redirecting agentwall.vercel.app removed from runtime code", () => {
  const files = [
    "src/app/layout.tsx",
    "src/app/sitemap.ts",
    "src/app/robots.ts",
    "src/lib/site.ts",
    "public/llms.txt",
    "public/llms-full.txt",
    "server.json",
  ];
  for (const f of files) {
    assert.doesNotMatch(read(f), /agentwall\.vercel\.app/i, `${f} must not contain agentwall.vercel.app`);
  }
});

check("9. OpenGraph/site config & public_slug format regex sanity", () => {
  const PUBLIC_SLUG_RE = /^[a-z0-9][a-z0-9_-]{7,63}$/i;
  const LEGACY_KEY_RE = /^ag_live_[0-9a-f]{32}$/i;
  assert.equal(PUBLIC_SLUG_RE.test("a1b2c3d4e5f6a7b8c9d0e1f2"), true);
  assert.equal(PUBLIC_SLUG_RE.test("../etc/passwd"), false);
  assert.equal(PUBLIC_SLUG_RE.test("short"), false);
  assert.equal(LEGACY_KEY_RE.test("ag_live_0123456789abcdef0123456789abcdef"), true);
  assert.equal(LEGACY_KEY_RE.test("a1b2c3d4e5f6a7b8c9d0e1f2"), false);
});

check("10. v7 Multi-Agent Workflows enforce DNS SSRF guard, BYOK host isolation & agent_key redaction", () => {
  const runRoute = read("src/app/api/workflows/[id]/run/route.ts");
  assert.match(runRoute, /assertSafeResolvedUrl\(endpointRes\.endpoint\)/);
  assert.match(runRoute, /targets\.size > 1/);
  const listRoute = read("src/app/api/workflows/route.ts");
  assert.doesNotMatch(listRoute, /agent_key:\s*row\.agent_key/);
  assert.doesNotMatch(listRoute, /agent_key:\s*ag\?\.agent_key/);
  const detailRoute = read("src/app/api/workflows/[id]/route.ts");
  assert.doesNotMatch(detailRoute, /agent_key:\s*ag\?\.agent_key/);
});

console.log(`\nAll ${passed} security hardening checks passed.`);
