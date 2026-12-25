import { createHmac } from "crypto";
import { validateUpstreamBaseUrl } from "./providers";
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

function buildFormattedBody(target: WebhookTarget, payload: AlertPayload): string {
  const headline = `AgentGate Alert: ${payload.event}`;
  const text = `${headline}\nAgent: ${payload.agentName}\n${payload.message}\nSpend: $${(payload.spendUsd ?? 0).toFixed(6)}${payload.protocol ? ` · Protocol: ${payload.protocol}` : ""}`;

  if (target.format === "telegram") {
    return JSON.stringify({
      text: `🛡 *${headline}*\n*Agent:* ${payload.agentName}\n*Detail:* ${payload.message}\n*Spend:* $${(payload.spendUsd ?? 0).toFixed(6)}`,
      parse_mode: "Markdown",
    });
  }

  if (target.format === "slack") {
    return JSON.stringify({
      text,
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `*${headline}*\n*Agent:* ${payload.agentName}\n*Detail:* ${payload.message}\n*Spend:* \`$${(payload.spendUsd ?? 0).toFixed(6)}\``,
          },
        },
      ],
    });
  }

  if (target.format === "discord") {
    return JSON.stringify({
      content: text,
      embeds: [
        {
          title: headline,
          description: payload.message,
          color: payload.event.includes("KILL") || payload.event.includes("INJECTION") || payload.event.includes("SECRET") ? 0xef4444 : 0xff5a1f,
          fields: [
            { name: "Agent", value: payload.agentName, inline: true },
            { name: "Spend (USD)", value: `$${(payload.spendUsd ?? 0).toFixed(6)}`, inline: true },
            ...(payload.protocol ? [{ name: "Protocol", value: payload.protocol, inline: true }] : []),
          ],
          timestamp: payload.timestamp,
        },
      ],
    });
  }

  return JSON.stringify({ source: "AgentGate-Firewall", ...payload });
}

export async function dispatchSingleWebhook(
  target: WebhookTarget,
  payload: AlertPayload
): Promise<{ ok: boolean; status: number }> {
  const check = validateUpstreamBaseUrl(target.url);
  if (!check.ok) return { ok: false, status: 0 };

  const body = buildFormattedBody(target, payload);
  const sig = createHmac("sha256", target.signing_secret || "agentgate").update(body).digest("hex");

  try {
    const res = await fetch(check.normalized, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-AgentGate-Event": payload.event,
        "X-AgentGate-Signature": `sha256=${sig}`,
      },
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
