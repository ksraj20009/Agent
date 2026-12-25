import { createClient } from "@supabase/supabase-js";

function escXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) =>
    c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === "&" ? "&amp;" : c === "'" ? "&apos;" : "&quot;"
  );
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ agent_id: string }> }
) {
  const { agent_id } = await context.params;
  let statusText = "PROTECTED";
  let isDanger = false;
  let label = "Protected by AgentWall";

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key && /^ag_live_[0-9a-f]{32}$/.test(agent_id)) {
    try {
      const sb = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
      const { data } = await sb.rpc("get_public_trust_page", { p_agent_key: agent_id });
      if (data && data.found) {
        label = String(data.agent_name).slice(0, 22);
        statusText = data.status === "FROZEN" ? "FROZEN" : "ACTIVE";
        isDanger = data.status === "FROZEN";
      } else {
        statusText = "PRIVATE";
      }
    } catch {
      statusText = "ACTIVE";
    }
  }

  const safeLabel = escXml(label);
  const safeStatus = escXml(statusText);
  const rightColor = isDanger ? "#EF4444" : "#FF5A1F";
  const lw = Math.max(100, label.length * 7.2 + 30);
  const rw = Math.max(70, statusText.length * 7.8 + 20);
  const total = lw + rw;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="24" role="img" aria-label="${safeLabel}: ${safeStatus}">
  <rect width="${total}" height="24" rx="6" fill="#0B0D12"/>
  <rect x="${lw}" width="${rw}" height="24" rx="6" fill="${rightColor}"/>
  <rect x="${lw}" width="6" height="24" fill="${rightColor}"/>
  <path d="M12 5L7.5 6.8V11.2C7.5 14.3 9.4 17 12 18C14.6 17 16.5 14.3 16.5 11.2V6.8L12 5Z" fill="#FF5A1F"/>
  <path d="M10.2 11.5H13.8M12 9.4V13.8" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round"/>
  <text x="${22 + (lw - 22) / 2}" y="15.5" fill="#FFFFFF" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" font-weight="700" text-anchor="middle">${safeLabel}</text>
  <text x="${lw + rw / 2}" y="15.5" fill="#FFFFFF" font-family="ui-monospace,monospace" font-size="10.5" font-weight="800" text-anchor="middle">${safeStatus}</text>
</svg>`;

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=120",
      "X-Protected-By": "AgentWall-Firewall",
    },
  });
}
