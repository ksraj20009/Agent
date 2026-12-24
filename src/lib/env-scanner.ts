export type EnvFindingSeverity = "CRITICAL" | "HIGH" | "MEDIUM";

export interface EnvFinding {
  line: number;
  key: string;
  severity: EnvFindingSeverity;
  issue: string;
  fix: string;
}

export interface EnvScanResult {
  totalVars: number;
  exposedCount: number;
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  findings: EnvFinding[];
  safeExample: string;
  summary: string;
}

const SECRET_KEY_RE =
  /(SECRET|PRIVATE|SERVICE_ROLE|API_KEY|ACCESS_TOKEN|PASSWORD|DATABASE_URL|WEBHOOK|SIGNING|AUTH_TOKEN|STRIPE_KEY|OPENAI|ANTHROPIC|GEMINI|RESEND)/i;
const PUBLIC_PREFIX_RE = /^(NEXT_PUBLIC_|VITE_|REACT_APP_|EXPO_PUBLIC_|PUBLIC_)/i;
const SAFE_PUBLIC_RE =
  /(SUPABASE_URL|SUPABASE_ANON_KEY|SUPABASE_PUBLISHABLE|SITE_URL|APP_URL|GA_ID|POSTHOG_KEY)/i;
const PLACEHOLDER_RE =
  /^(|<[^>]+>|your[_-].*|xxx+|placeholder|changeme|example.*|replace.*|sk-your.*|\.\.\.)$/i;

export function scanEnvFile(raw: string): EnvScanResult {
  const lines = raw.split(/\r?\n/);
  const findings: EnvFinding[] = [];
  const safeLines: string[] = [];
  let totalVars = 0;

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      safeLines.push(line);
      return;
    }

    const eq = trimmed.indexOf("=");
    if (eq <= 0) {
      safeLines.push(line);
      return;
    }

    totalVars += 1;
    const key = trimmed.slice(0, eq).trim().replace(/^export\s+/, "");
    const rawVal = trimmed.slice(eq + 1).trim();
    const unquoted = rawVal.replace(/^["']|["']$/g, "");
    const lineNum = idx + 1;

    const looksPlaceholder = PLACEHOLDER_RE.test(unquoted);
    const isSecretKey = SECRET_KEY_RE.test(key);
    const isPublic = PUBLIC_PREFIX_RE.test(key);

    // Build redacted .env.example line
    if (isSecretKey && !SAFE_PUBLIC_RE.test(key)) {
      safeLines.push(`${key}=<your_${key.toLowerCase()}>`);
    } else if (/^postgres(ql)?:\/\/|^mysql:\/\/|^mongodb/i.test(unquoted) && unquoted.includes("@")) {
      safeLines.push(`${key}=postgresql://user:password@host:5432/db`);
    } else if (/^(sk-|ghp_|AIza|AKIA|xox[baprs]-|SG\.|re_)/.test(unquoted)) {
      safeLines.push(`${key}=<redacted_secret>`);
    } else {
      safeLines.push(line);
    }

    if (isPublic && isSecretKey && !SAFE_PUBLIC_RE.test(key)) {
      findings.push({
        line: lineNum,
        key,
        severity: "CRITICAL",
        issue: `Secret exposed to browser bundle via public prefix (${key}).`,
        fix: `Rename to remove the public prefix (e.g. ${key.replace(PUBLIC_PREFIX_RE, "")}) and read only inside server routes.`,
      });
      return;
    }

    if (!looksPlaceholder && /^(sk-(live|proj|ant)-|ghp_|AKIA[0-9A-Z]{12,}|AIza[0-9A-Za-z_-]{20,}|xox[baprs]-)/.test(unquoted)) {
      findings.push({
        line: lineNum,
        key,
        severity: "CRITICAL",
        issue: "Live provider API key / credential detected inside plain text .env paste.",
        fix: "Rotate this key immediately if committed to Git, store only in Vercel/Supabase secrets, and keep .env.local gitignored.",
      });
      return;
    }

    if (!looksPlaceholder && /^postgres(ql)?:\/\/[^:]+:[^@]+@/i.test(unquoted)) {
      findings.push({
        line: lineNum,
        key,
        severity: "HIGH",
        issue: "Database URL contains an embedded username & password.",
        fix: "Keep only in server-side env vars; never prefix with NEXT_PUBLIC_ or commit to Git.",
      });
      return;
    }

    if (!looksPlaceholder && /PASSWORD|SECRET/i.test(key) && unquoted.length > 0 && unquoted.length < 10) {
      findings.push({
        line: lineNum,
        key,
        severity: "MEDIUM",
        issue: "Short/weak secret value (under 10 characters).",
        fix: "Use at least 32 random bytes (e.g. openssl rand -hex 32).",
      });
    }
  });

  const penalty = findings.reduce(
    (sum, f) => sum + (f.severity === "CRITICAL" ? 28 : f.severity === "HIGH" ? 16 : 8),
    0
  );
  const score = Math.max(0, 100 - penalty);
  const grade: EnvScanResult["grade"] =
    score >= 92 ? "A" : score >= 80 ? "B" : score >= 65 ? "C" : score >= 45 ? "D" : "F";

  return {
    totalVars,
    exposedCount: findings.filter((f) => f.severity === "CRITICAL" || f.severity === "HIGH").length,
    score,
    grade,
    findings,
    safeExample: safeLines.join("\n"),
    summary:
      findings.length === 0
        ? `Scanned ${totalVars} env var(s) — zero leaks detected!`
        : `Found ${findings.length} risk(s) across ${totalVars} env var(s) — Grade ${grade} (${score}/100).`,
  };
}
