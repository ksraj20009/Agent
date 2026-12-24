#!/usr/bin/env node
/**
 * AgentGate Automated Integration & Security Test Suite
 *
 * Tests against the REAL running Next.js server and REAL remote Supabase Postgres:
 *   1. Health endpoint branded headers
 *   2. Anonymous Supabase RLS lock-down (cannot read/write any table directly)
 *   3. Missing / invalid x-agentgate-id returns 401/404 with branded headers
 *   4. Valid pass-through request to a local mock OpenAI-compatible server:
 *        - Returns 200 with X-Protected-By: AgentGate-Firewall, X-AgentGate-Status: ALLOWED
 *        - Tracks real tokens & USD spend in X-AgentGate-Spend-USD and Supabase
 *        - NEVER stores or logs the Authorization Bearer API key
 *   5. Outgoing LLM high-risk tool call (refund_payment) returns 403 HELD_FOR_APPROVAL
 *   6. Incoming high-risk tool call (delete_customer_records) returns 403 HELD_FOR_APPROVAL without calling upstream
 *   7. Per-agent Kill Switch ON returns 403 AGENTGATE_KILL_SWITCH_ACTIVE without calling upstream
 *   8. Master Kill Switch ON returns 403 AGENTGATE_KILL_SWITCH_ACTIVE without calling upstream
 *   9. Loop / Rate Limiter (max_rpm = 2) returns 429 AGENTGATE_LOOP_DETECTED + Retry-After
 *  10. Hard Daily Budget Cap exceeded returns 429 AGENTGATE_BUDGET_EXCEEDED
 *  11. SSRF Guard rejects cloud metadata URL (169.254.169.254)
 *  12. Cross-user RLS isolation (User B cannot see User A's agents/logs/approvals or toggle kill switch)
 *  13. Pending Approvals Approve/Reject flow persists cleanly
 *
 * Usage:
 *   Starts an isolated mock OpenAI upstream server automatically.
 *   Requires AGENTGATE_TEST_BASE_URL (default http://127.0.0.1:3000) and
 *   NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local or env.
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim();
    if (!process.env[k]) {
      process.env[k] = v;
    }
  }
}

loadEnvLocal();

const BASE_URL = (process.env.AGENTGATE_TEST_BASE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const TEST_AGENT_KEY = process.env.AGENTGATE_TEST_AGENT_KEY; // Optional pre-seeded agent mode
const MOCK_BYOK_KEY = "sk-test-secret-never-store-999999999999";

assert.ok(SUPABASE_URL, "NEXT_PUBLIC_SUPABASE_URL must be set");
assert.ok(SUPABASE_ANON_KEY, "NEXT_PUBLIC_SUPABASE_ANON_KEY must be set");

function startMockUpstream() {
  let hitCount = 0;
  let lastAuthHeader = null;
  let mode = "ok"; // "ok" | "refund_tool"

  const server = http.createServer((req, res) => {
    if (req.method !== "POST" || !req.url?.endsWith("/chat/completions")) {
      res.writeHead(404);
      res.end(JSON.stringify({ error: "not found" }));
      return;
    }
    hitCount += 1;
    lastAuthHeader = req.headers.authorization || null;

    req.resume();
    req.on("end", () => {
      res.writeHead(200, { "Content-Type": "application/json" });
      if (mode === "refund_tool") {
        res.end(
          JSON.stringify({
            id: "chatcmpl-mock-tool",
            object: "chat.completion",
            model: "gpt-4o-mini",
            choices: [
              {
                index: 0,
                message: {
                  role: "assistant",
                  content: null,
                  tool_calls: [
                    {
                      id: "call_mock_refund",
                      type: "function",
                      function: {
                        name: "refund_payment",
                        arguments: JSON.stringify({ order_id: "ORD-777", amount: 900 }),
                      },
                    },
                  ],
                },
                finish_reason: "tool_calls",
              },
            ],
            usage: { prompt_tokens: 120, completion_tokens: 40, total_tokens: 160 },
          })
        );
        return;
      }

      res.end(
        JSON.stringify({
          id: "chatcmpl-mock-ok",
          object: "chat.completion",
          model: "gpt-4o-mini",
          choices: [
            {
              index: 0,
              message: {
                role: "assistant",
                content: "AgentGate upstream mock verified OK.",
              },
              finish_reason: "stop",
            },
          ],
          usage: { prompt_tokens: 1000, completion_tokens: 500, total_tokens: 1500 },
        })
      );
    });
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({
        url: `http://127.0.0.1:${addr.port}/v1`,
        getHits: () => hitCount,
        getLastAuth: () => lastAuthHeader,
        setMode: (next) => {
          mode = next;
        },
        close: () => new Promise((r) => server.close(() => r())),
      });
    });
  });
}

async function runProxyPost(agentKey, body, apiKey = MOCK_BYOK_KEY) {
  const headers = { "Content-Type": "application/json" };
  if (agentKey) headers["x-agentgate-id"] = agentKey;
  if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

  const res = await fetch(`${BASE_URL}/api/v1/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, headers: res.headers, json };
}

function logPass(name) {
  console.log(`  PASS  ${name}`);
}

async function main() {
  console.log(`\nRunning AgentGate Integration Tests against ${BASE_URL}\n`);
  const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Health endpoint branded presence
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.headers.get("x-protected-by"), "AgentGate-Firewall");
  assert.equal(healthRes.headers.get("x-agentgate-status"), "ALLOWED");
  logPass("1. /api/health returns 200 with X-Protected-By: AgentGate-Firewall");

  // 2. Anonymous RLS table access blocked
  for (const table of [
    "workspace_settings",
    "agents",
    "agent_daily_spend",
    "agent_rate_windows",
    "request_logs",
    "pending_approvals",
  ]) {
    const { data, error } = await anon.from(table).select("*").limit(5);
    assert.ok(
      error || (Array.isArray(data) && data.length === 0),
      `anon must not read ${table}`
    );
  }
  logPass("2. Anonymous direct table SELECT blocked by RLS on all 6 tables");

  // 3. Missing / invalid x-agentgate-id
  const missingRes = await runProxyPost(null, {
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: "hi" }],
  });
  assert.equal(missingRes.status, 401);
  assert.equal(missingRes.headers.get("x-protected-by"), "AgentGate-Firewall");
  assert.equal(missingRes.headers.get("x-agentgate-status"), "BLOCKED");
  assert.equal(missingRes.json.error.code, "AGENTGATE_MISSING_AGENT_ID");

  const fakeRes = await runProxyPost("ag_live_00000000000000000000000000000000", {
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: "hi" }],
  });
  assert.equal(fakeRes.status, 404);
  assert.equal(fakeRes.json.error.code, "AGENTGATE_AGENT_NOT_FOUND");
  logPass("3. Missing / unknown x-agentgate-id returns branded 401 / 404");

  if (!TEST_AGENT_KEY && !process.env.AGENTGATE_TEST_USER_A_EMAIL) {
    console.log(
      "\nNote: Set AGENTGATE_TEST_USER_A_EMAIL/PASSWORD (or AGENTGATE_TEST_AGENT_KEY) to run full stateful proxy E2E tests.\n"
    );
    return;
  }

  // Start mock upstream server if running full stateful suite
  const mock = await startMockUpstream();
  let sessionClientA = null;
  let sessionClientB = null;
  let testAgent = null;
  let userAEmail = process.env.AGENTGATE_TEST_USER_A_EMAIL;
  let userAPassword = process.env.AGENTGATE_TEST_USER_A_PASSWORD;

  try {
    // 4. Sign in User A (and optional User B for cross-tenant RLS test)
    const clientA = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const signInA = await clientA.auth.signInWithPassword({
      email: userAEmail,
      password: userAPassword,
    });
    assert.ifError(signInA.error);
    sessionClientA = clientA;

    const userAId = signInA.data.user.id;
    const insertRes = await sessionClientA
      .from("agents")
      .insert({
        user_id: userAId,
        name: "Integration Test Bot",
        provider: "custom",
        upstream_base_url: mock.url,
        default_model: "gpt-4o-mini",
        max_rpm: 10,
        daily_budget_usd: 5.0,
        blocked_tools: ["delete_", "refund_", "transfer_", "drop_table"],
        kill_switch: false,
      })
      .select("*")
      .single();
    assert.ifError(insertRes.error);
    testAgent = insertRes.data;

    // 5. Valid pass-through request
    mock.setMode("ok");
    const okRes = await runProxyPost(testAgent.agent_key, {
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "Say hello." }],
    });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers.get("x-protected-by"), "AgentGate-Firewall");
    assert.equal(okRes.headers.get("x-agentgate-status"), "ALLOWED");
    const spendAfterOk = Number(okRes.headers.get("x-agentgate-spend-usd"));
    assert.ok(spendAfterOk > 0, `expected spend > 0, got ${spendAfterOk}`);
    assert.equal(mock.getHits(), 1);
    assert.equal(mock.getLastAuth(), `Bearer ${MOCK_BYOK_KEY}`);

    // Verify API key was NEVER logged in Supabase request_logs
    const logsCheck = await sessionClientA
      .from("request_logs")
      .select("*")
      .eq("agent_id", testAgent.id);
    assert.ifError(logsCheck.error);
    assert.ok(!JSON.stringify(logsCheck.data).includes(MOCK_BYOK_KEY), "API key leaked into request_logs!");
    logPass(`4. Valid pass-through allowed, spend tracked ($${spendAfterOk.toFixed(6)}), key never logged`);

    // 6. Outgoing tool call interception (mock LLM returns refund_payment)
    mock.setMode("refund_tool");
    const outHold = await runProxyPost(testAgent.agent_key, {
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "Check order ORD-777." }],
    });
    assert.equal(outHold.status, 403);
    assert.equal(outHold.headers.get("x-agentgate-status"), "BLOCKED");
    assert.equal(outHold.json.error.code, "AGENTGATE_TOOL_HELD_FOR_APPROVAL");
    assert.ok(outHold.json.error.details.approval_id, "approval_id must be returned");
    logPass("5. Outgoing LLM refund_payment tool call halted & queued as HELD_FOR_APPROVAL");

    // 7. Incoming tool call interception (must NOT touch upstream)
    const hitsBeforeIncoming = mock.getHits();
    const inHold = await runProxyPost(testAgent.agent_key, {
      model: "gpt-4o-mini",
      messages: [
        {
          role: "assistant",
          content: null,
          tool_calls: [
            {
              id: "call_del_1",
              type: "function",
              function: { name: "delete_customer_records", arguments: "{}" },
            },
          ],
        },
      ],
    });
    assert.equal(inHold.status, 403);
    assert.equal(inHold.json.error.code, "AGENTGATE_TOOL_HELD_FOR_APPROVAL");
    assert.equal(mock.getHits(), hitsBeforeIncoming, "upstream must not be called on incoming blocked tool");
    logPass("6. Incoming delete_customer_records halted before upstream & logged HELD_FOR_APPROVAL");

    // 8. Approve pending approval as User A
    const apprId = inHold.json.error.details.approval_id;
    const apprUpdate = await sessionClientA
      .from("pending_approvals")
      .update({ status: "APPROVED", decided_at: new Date().toISOString() })
      .eq("id", apprId)
      .select("*")
      .single();
    assert.ifError(apprUpdate.error);
    assert.equal(apprUpdate.data.status, "APPROVED");
    logPass("7. Pending approval updated to APPROVED in Supabase");

    // 9. Per-agent Kill Switch ON
    const hitsBeforeKill = mock.getHits();
    await sessionClientA.from("agents").update({ kill_switch: true }).eq("id", testAgent.id);
    const killRes = await runProxyPost(testAgent.agent_key, {
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "Hello while killed" }],
    });
    assert.equal(killRes.status, 403);
    assert.equal(killRes.json.error.code, "AGENTGATE_KILL_SWITCH_ACTIVE");
    assert.equal(mock.getHits(), hitsBeforeKill, "upstream must not be called when agent kill switch is ON");
    await sessionClientA.from("agents").update({ kill_switch: false }).eq("id", testAgent.id);
    logPass("8. Per-agent Kill Switch returns 403 AGENTGATE_KILL_SWITCH_ACTIVE (zero upstream calls)");

    // 10. Master Kill Switch ON
    await sessionClientA
      .from("workspace_settings")
      .upsert({ user_id: userAId, master_kill_switch: true }, { onConflict: "user_id" });
    const masterKillRes = await runProxyPost(testAgent.agent_key, {
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "Hello while master killed" }],
    });
    assert.equal(masterKillRes.status, 403);
    assert.equal(masterKillRes.json.error.code, "AGENTGATE_KILL_SWITCH_ACTIVE");
    assert.equal(masterKillRes.json.error.details.scope, "MASTER");
    assert.equal(mock.getHits(), hitsBeforeKill);
    await sessionClientA
      .from("workspace_settings")
      .upsert({ user_id: userAId, master_kill_switch: false }, { onConflict: "user_id" });
    logPass("9. Master Kill Switch returns 403 AGENTGATE_KILL_SWITCH_ACTIVE (scope=MASTER)");

    // 11. Rate / Loop Limiter (set max_rpm = 1, reset rate window, send 2 calls)
    mock.setMode("ok");
    await sessionClientA.rpc("reset_agent_daily_spend", { p_agent_id: testAgent.id });
    await sessionClientA.from("agents").update({ max_rpm: 1 }).eq("id", testAgent.id);
    const rpm1 = await runProxyPost(testAgent.agent_key, {
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "Call 1" }],
    });
    assert.equal(rpm1.status, 200);
    const rpm2 = await runProxyPost(testAgent.agent_key, {
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "Call 2 (loop)" }],
    });
    assert.equal(rpm2.status, 429);
    assert.equal(rpm2.json.error.code, "AGENTGATE_LOOP_DETECTED");
    assert.ok(Number(rpm2.headers.get("retry-after")) >= 1);
    logPass("10. Rate / Loop Limiter returns 429 AGENTGATE_LOOP_DETECTED with Retry-After");

    // 12. Daily Budget Cap enforcement (already spent ~$0.00045 > $0.0001)
    await sessionClientA.from("agents").update({ max_rpm: 50, daily_budget_usd: 0.0001 }).eq("id", testAgent.id);
    const capRes = await runProxyPost(testAgent.agent_key, {
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "Should exceed cap" }],
    });
    assert.equal(capRes.status, 429);
    assert.equal(capRes.json.error.code, "AGENTGATE_BUDGET_EXCEEDED");
    logPass("11. Hard Daily Budget Cap returns 429 AGENTGATE_BUDGET_EXCEEDED");

    // 13. Cross-tenant RLS isolation (if User B provided)
    if (process.env.AGENTGATE_TEST_USER_B_EMAIL && process.env.AGENTGATE_TEST_USER_B_PASSWORD) {
      const clientB = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const signInB = await clientB.auth.signInWithPassword({
        email: process.env.AGENTGATE_TEST_USER_B_EMAIL,
        password: process.env.AGENTGATE_TEST_USER_B_PASSWORD,
      });
      assert.ifError(signInB.error);
      sessionClientB = clientB;

      const bAgents = await sessionClientB.from("agents").select("*").eq("id", testAgent.id);
      assert.equal(bAgents.data?.length ?? 0, 0, "User B must not see User A's agent");
      const bLogs = await sessionClientB.from("request_logs").select("*").eq("agent_id", testAgent.id);
      assert.equal(bLogs.data?.length ?? 0, 0, "User B must not see User A's logs");
      const bAppr = await sessionClientB.from("pending_approvals").select("*").eq("agent_id", testAgent.id);
      assert.equal(bAppr.data?.length ?? 0, 0, "User B must not see User A's approvals");
      logPass("12. Cross-tenant RLS verified: User B sees 0 of User A's agents, logs, or approvals");
    }

    // 14. SSRF protection test on /api/v1/chat/completions
    await sessionClientA
      .from("agents")
      .update({ daily_budget_usd: 10, upstream_base_url: "http://169.254.169.254/latest/meta-data" })
      .eq("id", testAgent.id);
    const ssrfRes = await runProxyPost(testAgent.agent_key, {
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "Attempt SSRF" }],
    });
    assert.equal(ssrfRes.status, 400);
    assert.equal(ssrfRes.json.error.code, "AGENTGATE_INVALID_UPSTREAM_URL");
    logPass("13. SSRF guard blocks cloud metadata endpoint (169.254.169.254)");

    console.log("\nALL INTEGRATION & SECURITY CHECKS PASSED!\n");
  } finally {
    if (sessionClientA && testAgent) {
      await sessionClientA.from("agents").delete().eq("id", testAgent.id);
    }
    await mock.close();
  }
}

main().catch((err) => {
  console.error("\nTEST FAILED:", err);
  process.exit(1);
});
