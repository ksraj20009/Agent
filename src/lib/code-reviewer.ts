import { redactSecrets } from "./inspection";

export type ReviewSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export interface ReviewFinding {
  id: string;
  severity: ReviewSeverity;
  category: string;
  title: string;
  line: number;
  excerpt: string;
  explanation: string;
  fix: string;
}

export interface CodeReviewResult {
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  findings: ReviewFinding[];
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  summary: string;
  fixPrompt: string;
  markdownReport: string;
  redactedPreview: string;
}

interface RuleDef {
  id: string;
  severity: ReviewSeverity;
  category: string;
  title: string;
  regex: RegExp;
  explanation: string;
  fix: string;
  languages?: string[];
  checkWholeFile?: (code: string) => boolean;
}

const REVIEW_RULES: RuleDef[] = [
  {
    id: "hardcoded_secret",
    severity: "CRITICAL",
    category: "Secrets",
    title: "Possible hardcoded API key or secret token",
    regex: /\b(sk-(?:proj-|ant-|or-v1-)?[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|sb_secret_[A-Za-z0-9_-]{12,})\b|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/,
    explanation: "Hardcoded credentials committed to Git or exposed in client bundles can be scraped and abused within minutes.",
    fix: "Move the secret into environment variables (.env.local / Vercel / Railway) and rotate the exposed key immediately.",
  },
  {
    id: "sql_injection",
    severity: "CRITICAL",
    category: "Security",
    title: "Potential SQL injection via string interpolation",
    regex: /(?:SELECT|INSERT|UPDATE|DELETE|DROP)\b[^\n;`'"]*\$\{|\.(?:query|execute|raw)\s*\(\s*`[^`]*\$\{/i,
    explanation: "Interpolating variables directly into SQL strings allows attackers to alter query logic or exfiltrate tables.",
    fix: "Use parameterized queries ($1, $2) or your ORM/Supabase query builder (.eq(), .rpc()).",
  },
  {
    id: "cmd_injection",
    severity: "CRITICAL",
    category: "Security",
    title: "Possible command injection / unsafe shell execution",
    regex: /\b(?:execSync|child_process\.exec|os\.system)\s*\(|subprocess\.(?:run|Popen|call)\([^)]*shell\s*=\s*True/,
    explanation: "Passing dynamic input to a shell interpreter enables arbitrary command execution on the server.",
    fix: "Use execFile / spawn with an argument array (shell: false) and strictly allowlist arguments.",
  },
  {
    id: "xss_sink",
    severity: "HIGH",
    category: "Security",
    title: "Unsafe HTML injection sink (XSS risk)",
    regex: /dangerouslySetInnerHTML|\.innerHTML\s*=|document\.write\s*\(/,
    explanation: "Inserting unsanitized strings as HTML lets attackers execute arbitrary scripts in users' browsers.",
    fix: "Render plain JSX/textContent or sanitize HTML strictly with DOMPurify before rendering.",
  },
  {
    id: "eval_usage",
    severity: "HIGH",
    category: "Security",
    title: "Dynamic code execution via eval() or new Function()",
    regex: /\b(?:eval\s*\(|new\s+Function\s*\()/,
    explanation: "eval and new Function execute arbitrary strings as code and often enable XSS or RCE.",
    fix: "Replace with safe JSON.parse(), a lookup map, or explicit control flow.",
  },
  {
    id: "ssrf_metadata",
    severity: "HIGH",
    category: "Security",
    title: "Cloud metadata IP referenced (SSRF risk)",
    regex: /169\.254\.169\.254|metadata\.google\.internal/,
    explanation: "Allowing user-controlled URLs to reach internal metadata endpoints leaks cloud IAM credentials.",
    fix: "Validate outbound URLs to require HTTPS and reject private/loopback/link-local IP ranges.",
  },
  {
    id: "cors_wildcard_creds",
    severity: "HIGH",
    category: "Security",
    title: "Permissive CORS wildcard combined with credentials",
    regex: /Access-Control-Allow-Origin['"]?\s*[:=]\s*['"]\*['"][\s\S]{0,160}Access-Control-Allow-Credentials/i,
    explanation: "Wildcard CORS headers weaken origin boundaries on authenticated API routes.",
    fix: "Reflect only explicitly allowlisted origins when handling cookies or sensitive credentials.",
  },
  {
    id: "weak_crypto_token",
    severity: "HIGH",
    category: "Crypto",
    title: "Insecure randomness or weak hash (MD5/SHA1/Math.random)",
    regex: /createHash\(['"](?:md5|sha1)['"]\)|hashlib\.(?:md5|sha1)\(/i,
    explanation: "MD5 and SHA-1 are cryptographically broken for security checks or password/token hashing.",
    fix: "Use SHA-256+, bcrypt/scrypt/Argon2 for passwords, and crypto.randomBytes() for tokens.",
  },
  {
    id: "supabase_missing_rls",
    severity: "HIGH",
    category: "Database",
    title: "CREATE TABLE detected without ENABLE ROW LEVEL SECURITY",
    regex: /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:public\.)?\w+/i,
    explanation: "Tables exposed in Supabase public schema without RLS can be read or modified by anyone with the anon key.",
    fix: "Add ALTER TABLE <name> ENABLE ROW LEVEL SECURITY; and strict auth.uid() = user_id policies.",
    checkWholeFile: (code) =>
      /CREATE\s+TABLE/i.test(code) && !/ENABLE\s+ROW\s+LEVEL\s+SECURITY/i.test(code),
  },
  {
    id: "sensitive_log",
    severity: "MEDIUM",
    category: "Privacy",
    title: "Potential logging of sensitive credential or header",
    regex: /console\.(?:log|info|warn|error)\s*\([^)]*(?:password|apiKey|api_key|authorization|bearer|secret|token)[^)]*\)/i,
    explanation: "Secrets written to logs persist in hosting dashboards and monitoring pipelines.",
    fix: "Redact or omit credentials, Authorization headers, and tokens before logging.",
  },
  {
    id: "empty_catch",
    severity: "MEDIUM",
    category: "Reliability",
    title: "Empty catch block silently swallows errors",
    regex: /catch\s*(?:\([^)]*\))?\s*\{\s*\}/,
    explanation: "Silently dropping errors hides outages, failed database writes, and security violations.",
    fix: "Log a sanitized diagnostic message, return a typed error response, or explain why ignoring is intentional.",
  },
  {
    id: "ts_any",
    severity: "MEDIUM",
    category: "Type Safety",
    title: "Loose TypeScript 'any' or @ts-ignore suppression",
    regex: /:\s*any\b|@ts-ignore\b|@ts-nocheck\b/,
    explanation: "Bypassing TypeScript checks hides null-reference bugs and contract mismatches at runtime.",
    fix: "Replace with unknown + Zod/type guards or an explicit interface.",
  },
  {
    id: "unbounded_select",
    severity: "MEDIUM",
    category: "Performance",
    title: "Unbounded SELECT * query",
    regex: /SELECT\s+\*\s+FROM\s+/i,
    explanation: "Fetching all columns without explicit limits can exhaust free-tier database bandwidth and memory.",
    fix: "Select only required columns and apply a LIMIT / pagination bound.",
  },
  {
    id: "insecure_http",
    severity: "LOW",
    category: "Transport",
    title: "Plain HTTP URL (non-localhost)",
    regex: /http:\/\/(?!localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])[a-z0-9.-]+/i,
    explanation: "Unencrypted HTTP traffic can be intercepted or tampered with on public networks.",
    fix: "Upgrade external URLs to https://.",
  },
  {
    id: "todo_hygiene",
    severity: "LOW",
    category: "Hygiene",
    title: "Unresolved TODO / FIXME / HACK marker",
    regex: /\b(?:TODO|FIXME|HACK|XXX)\b/,
    explanation: "Leftover markers often signal incomplete edge cases or temporary workarounds.",
    fix: "Resolve the item or convert it into a tracked issue before production launch.",
  },
];

const PENALTY: Record<ReviewSeverity, number> = {
  CRITICAL: 25,
  HIGH: 14,
  MEDIUM: 6,
  LOW: 2,
};

function scoreToGrade(score: number): "A" | "B" | "C" | "D" | "F" {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 65) return "C";
  if (score >= 45) return "D";
  return "F";
}

export function runCodeReview(
  rawCode: string,
  title = "Code Review",
  language = "typescript"
): CodeReviewResult {
  const lines = rawCode.split(/\r?\n/);
  const findings: ReviewFinding[] = [];
  const seenKeys = new Set<string>();

  for (const rule of REVIEW_RULES) {
    if (rule.checkWholeFile && !rule.checkWholeFile(rawCode)) {
      continue;
    }

    lines.forEach((lineText, idx) => {
      if (findings.length >= 40) return;
      if (!rule.regex.test(lineText)) return;
      const dedupeKey = `${rule.id}:${idx + 1}`;
      if (seenKeys.has(dedupeKey)) return;
      seenKeys.add(dedupeKey);

      findings.push({
        id: `f_${rule.id}_${idx + 1}`,
        severity: rule.severity,
        category: rule.category,
        title: rule.title,
        line: idx + 1,
        excerpt: redactSecrets(lineText.trim()).slice(0, 140),
        explanation: rule.explanation,
        fix: rule.fix,
      });
    });
  }

  const order: Record<ReviewSeverity, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
  findings.sort((a, b) => order[a.severity] - order[b.severity] || a.line - b.line);

  let criticalCount = 0;
  let highCount = 0;
  let mediumCount = 0;
  let lowCount = 0;
  let totalPenalty = 0;

  for (const f of findings) {
    if (f.severity === "CRITICAL") criticalCount += 1;
    else if (f.severity === "HIGH") highCount += 1;
    else if (f.severity === "MEDIUM") mediumCount += 1;
    else lowCount += 1;
    totalPenalty += PENALTY[f.severity];
  }

  const score = Math.max(0, Math.min(100, 100 - totalPenalty));
  const grade = scoreToGrade(score);

  const summary =
    findings.length === 0
      ? `Clean pass (${score}/100, Grade ${grade}). Zero static security, privacy, or reliability issues detected.`
      : `Score ${score}/100 (Grade ${grade}): ${findings.length} finding(s) — ${criticalCount} critical, ${highCount} high, ${mediumCount} medium, ${lowCount} low.`;

  const markdownReport = [
    `## KillLatch Code Review — ${title}`,
    `**Score:** ${score}/100 (Grade **${grade}**) · **Language:** \`${language}\``,
    "",
    findings.length === 0
      ? "No static issues found. Ready for manual QA and integration testing."
      : findings
          .map(
            (f) =>
              `- **[${f.severity}] Line ${f.line} — ${f.title}** (\`${f.category}\`)\n  - Code: \`${f.excerpt}\`\n  - Why: ${f.explanation}\n  - Fix: ${f.fix}`
          )
          .join("\n"),
  ].join("\n");

  const fixPrompt =
    findings.length === 0
      ? `Review this ${language} code ("${title}") for subtle logic bugs, race conditions, and edge cases.`
      : [
          `Fix ALL KillLatch Code Review findings below in "${title}" (${language}) with minimal, clean edits and zero placeholders:`,
          ...findings
            .slice(0, 12)
            .map((f) => `- [${f.severity}] Line ${f.line}: ${f.title} — ${f.fix}`),
          "",
          "Verify lint, typecheck, and build pass cleanly after applying fixes.",
        ].join("\n");

  return {
    score,
    grade,
    findings,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    summary,
    fixPrompt,
    markdownReport,
    redactedPreview: redactSecrets(rawCode).slice(0, 1900),
  };
}
