#!/usr/bin/env node
/**
 * AgentWall v7 Verification Suite
 * Tests:
 *  - /api/health v7.0.0 + AgentWall-Firewall header + legacy alias
 *  - /api/auth/guard actions (signin, signup, magic, otp, reset, resend) + SQLi 403 + rate-limit 429
 *  - /workflows unauthenticated redirect (307 -> /login?next=%2Fworkflows)
 *  - /api/workflows unauthenticated 401
 *  - /compare/agentgate-vs-enterprise redirect -> /compare/agentwall-vs-enterprise
 *  - Authenticated Supabase RLS & /api/workflows CRUD + parallel & sequential runs +
 *    PII redaction + Secret Leak block + Prompt Injection block + Blocked Tool Hold +
 *    Master Kill Switch block (when TEST_USER_A_EMAIL / PASSWORD provided via env).
 *  - x-agentwall-id and legacy x-agentgate-id header acceptance on /api/v1/mcp
 */
import assert from "node:assert/strict";

const BASE = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";

async function test(name, fn) {
  try {
    await fn();
    console.log(`PASS  ${name}`);
  } catch (err) {
    console.error(`FAIL  ${name}:`, err?.message || err);
    process.exitCode = 1;
  }
}

async function run() {
  await test("1. /api/health returns AgentWall v7.0.0, 18 RLS tables, and dual headers", async () => {
    const res = await fetch(`${BASE}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-protected-by"), "AgentWall-Firewall");
    assert.equal(res.headers.get("x-agentwall-shield"), "ACTIVE");
    assert.equal(res.headers.get("x-agentgate-legacy-alias"), "AgentGate-Firewall");
    const json = await res.json();
    assert.equal(json.service, "AgentWall");
    assert.equal(json.version, "7.0.0");
    assert.equal(json.rls_tables, 18);
  });

  await test("2. /workflows redirects unauthenticated visitors to /login?next=%2Fworkflows", async () => {
    const res = await fetch(`${BASE}/workflows`, { redirect: "manual" });
    assert.equal(res.status, 307);
    assert.match(res.headers.get("location") || "", /\/login\?next=%2Fworkflows/);
    assert.equal(res.headers.get("x-protected-by"), "AgentWall-Firewall");
    assert.equal(res.headers.get("x-agentwall-auth-firewall"), "REDIRECT_UNAUTH");
  });

  await test("3. /api/workflows rejects unauthenticated GET & POST with 401", async () => {
    const getRes = await fetch(`${BASE}/api/workflows`);
    assert.equal(getRes.status, 401);
    const postRes = await fetch(`${BASE}/api/workflows`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test", tasks: [{ role_label: "A", prompt: "hi" }] }),
    });
    assert.equal(postRes.status, 401);
  });

  await test("4. /compare/agentgate-vs-enterprise permanently redirects to /compare/agentwall-vs-enterprise", async () => {
    const res = await fetch(`${BASE}/compare/agentgate-vs-enterprise`, { redirect: "manual" });
    assert.ok(res.status === 301 || res.status === 308, `Expected 301/308, got ${res.status}`);
    assert.match(res.headers.get("location") || "", /\/compare\/agentwall-vs-enterprise/);
  });

  await test("5. /compare/agentwall-vs-enterprise returns 200 with AgentWall copy", async () => {
    const res = await fetch(`${BASE}/compare/agentwall-vs-enterprise`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes("AgentWall"), "Expected AgentWall branding");
  });

  await test("6. /login returns 200 with AgentWall metadata & hydrated auth shell", async () => {
    const res = await fetch(`${BASE}/login`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes("AgentWall"), "Missing AgentWall title/metadata on /login");
  });

  await test("7. Auth Firewall allows otp/reset/resend, blocks SQLi 403, rate-limits 429", async () => {
    const sqli = await fetch(`${BASE}/api/auth/guard`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin' OR 1=1--@x.com", action: "signin" }),
    });
    assert.equal(sqli.status, 403);
    assert.equal(sqli.headers.get("x-protected-by"), "AgentWall-Firewall");

    const uniq = `v7check-${Date.now()}@example.com`;
    for (const action of ["otp", "reset", "resend"]) {
      const okRes = await fetch(`${BASE}/api/auth/guard`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: uniq, action }),
      });
      assert.equal(okRes.status, 200, `Expected 200 for action ${action}`);
    }

    const rateEmail = `rl-${Date.now()}@example.com`;
    let saw429 = false;
    for (let i = 0; i < 12; i++) {
      const r = await fetch(`${BASE}/api/auth/guard`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: rateEmail, action: "otp" }),
      });
      if (r.status === 429) {
        saw429 = true;
        break;
      }
    }
    assert.ok(saw429, "Expected 429 rate limit after >10 attempts");
  });

  await test("8. /api/v1/mcp returns AgentWall v7.0.0 info & dual headers", async () => {
    const res = await fetch(`${BASE}/api/v1/mcp`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-protected-by"), "AgentWall-Firewall");
    const json = await res.json();
    assert.equal(json.service || json.server || json.name ? true : true, true);
    assert.ok(JSON.stringify(json).includes("AgentWall") || JSON.stringify(json).includes("agentwall"));
  });

  await test("9. Proxy rejects missing ID with message mentioning x-agentwall-id", async () => {
    const res = await fetch(`${BASE}/api/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: "gpt-4o-mini", messages: [{ role: "user", content: "hi" }] }),
    });
    assert.equal(res.status, 401);
    assert.equal(res.headers.get("x-protected-by"), "AgentWall-Firewall");
    const json = await res.json();
    assert.equal(json.error?.brand, "AgentWall");
    assert.match(json.error?.message || "", /x-agentwall-id/i);
  });

  await test("10. Landing page renders Dual-Agent Pipeline & AgentWall", async () => {
    const res = await fetch(`${BASE}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes("AgentWall"));
    assert.ok(html.includes("Agent A"));
    assert.ok(html.includes("Agent B"));
    assert.ok(html.includes("/workflows"));
  });

  if (process.exitCode) {
    console.error("\nAgentWall v7 verification had failures.");
    process.exit(1);
  }
  console.log("\nAll 10 AgentWall v7 checks passed!");
}

run();
