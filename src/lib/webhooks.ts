import { createHmac } from "crypto";
import { assertSafeResolvedUrl } from "./ssrf-server";
import type { WebhookTarget } from "./types";

export interface AlertPayload {
  event: string;
  agentName: string;
  protocol?: string;
  message: string;
  spendUsd?: number;
  httpStatus?: number;
  timestamp: string;
  details?: Record<string, unknown>;
}

function escapeTelegramMarkdown(s: string): string {
  return s.replace(/([_*`[\]\\])/g, "\\$1");
}

function escapeSlackMrkdwn(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/([*_~`])/g, "\u200b$1");
}

function escapeDiscordMarkdown(s: string): string {
  return s
    .replace(/([\\*_~`|>\[\]()])/g, "\\$1")
    .replace(/@(everyone|here)/gi, "@\u200b$1");
}

function buildFormattedBody(target: WebhookTarget, payload: AlertPayload): string {
  const headline = `KillLatch Alert: ${payload.event}`;
  const spendStr = `$${(payload.spendUsd ?? 0).toFixed(6)}`;
  const text = `${headline}\nAgent: ${payload.agentName}\n${payload.message}\nSpend: ${spendStr}${payload.protocol ? ` · Protocol: ${payload.protocol}` : ""}`;

  if (target.format === "telegram") {
    return JSON.stringify({
      text: `🛡 *${escapeTelegramMarkdown(headline)}*\n*Agent:* ${escapeTelegramMarkdown(payload.agentName)}\n*Detail:* ${escapeTelegramMarkdown(payload.message)}\n*Spend:* ${escapeTelegramMarkdown(spendStr)}`,
      parse_mode: "Markdown",
    });
  }

  if (target.format === "slack") {
    return JSON.stringify({
      text: escapeSlackMrkdwn(text),
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `*${escapeSlackMrkdwn(headline)}*\n*Agent:* ${escapeSlackMrkdwn(payload.agentName)}\n*Detail:* ${escapeSlackMrkdwn(payload.message)}\n*Spend:* \`${spendStr}\``,
          },
        },
      ],
    });
  }

  if (target.format === "discord") {
    return JSON.stringify({
      content: escapeDiscordMarkdown(text),
      allowed_mentions: { parse: [] },
      embeds: [
        {
          title: escapeDiscordMarkdown(headline),
          description: escapeDiscordMarkdown(payload.message),
          color: payload.event.includes("KILL") || payload.event.includes("INJECTION") || payload.event.includes("SECRET") ? 0xef4444 : 0xff5a1f,
          fields: [
            { name: "Agent", value: escapeDiscordMarkdown(payload.agentName), inline: true },
            { name: "Spend (USD)", value: spendStr, inline: true },
            ...(payload.protocol ? [{ name: "Protocol", value: escapeDiscordMarkdown(payload.protocol), inline: true }] : []),
          ],
          timestamp: payload.timestamp,
        },
      ],
    });
  }

  return JSON.stringify({ source: "KillLatch-Firewall", ...payload });
}

export async function dispatchSingleWebhook(
  target: WebhookTarget,
  payload: AlertPayload
): Promise<{ ok: boolean; status: number }> {
  const check = await assertSafeResolvedUrl(target.url);
  if (!check.ok) return { ok: false, status: 0 };

  const body = buildFormattedBody(target, payload);
  const signingSecret = typeof target.signing_secret === "string" ? target.signing_secret.trim() : "";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-KillLatch-Event": payload.event,
  };
  if (signingSecret) {
    const sig = createHmac("sha256", signingSecret).update(body).digest("hex");
    headers["X-KillLatch-Signature"] = `sha256=${sig}`;
  }

  try {
    const res = await fetch(check.normalized, {
      method: "POST",
      headers,
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(4000),
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

export async function dispatchAlertWebhooks(
  webhooks: WebhookTarget[] | undefined,
  payload: AlertPayload
): Promise<void> {
  if (!Array.isArray(webhooks) || webhooks.length === 0) return;
  const matching = webhooks.filter((w) => Array.isArray(w.events) && (w.events.includes(payload.event) || w.events.includes("*")));
  if (matching.length === 0) return;
  await Promise.allSettled(matching.slice(0, 5).map((target) => dispatchSingleWebhook(target, payload)));
}
