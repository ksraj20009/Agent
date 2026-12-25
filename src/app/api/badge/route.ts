import { NextRequest } from "next/server";

function escXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) =>
    c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === "&" ? "&amp;" : c === "'" ? "&apos;" : "&quot;"
  );
}

export async function GET(request: NextRequest) {
  const rawLabel = (request.nextUrl.searchParams.get("label") ?? "AgentWall").slice(0, 24);
  const rawStatus = (request.nextUrl.searchParams.get("status") ?? "ACTIVE").toUpperCase().slice(0, 18);
  const isBlocked = rawStatus.includes("KILL") || rawStatus.includes("BLOCK") || rawStatus.includes("FROZEN");

  const label = escXml(rawLabel);
  const status = escXml(rawStatus);
  const rightColor = isBlocked ? "#DC2626" : "#FF5500";
  const lw = Math.max(82, rawLabel.length * 7.6 + 28);
  const rw = Math.max(66, rawStatus.length * 7.8 + 20);
  const total = lw + rw;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="24" role="img" aria-label="${label}: ${status}">
  <title>${label}: ${status}</title>
  <rect width="${total}" height="24" rx="6" fill="#0F172A"/>
  <rect x="${lw}" width="${rw}" height="24" rx="6" fill="${rightColor}"/>
  <rect x="${lw}" width="6" height="24" fill="${rightColor}"/>
  <path d="M12 5L7.5 6.8V11.2C7.5 14.3 9.4 17 12 18C14.6 17 16.5 14.3 16.5 11.2V6.8L12 5Z" fill="#FF5500"/>
  <path d="M10.2 11.5H13.8M12 9.4V13.8" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round"/>
  <text x="${22 + (lw - 22) / 2}" y="15.5" fill="#FFFFFF" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" font-weight="700" text-anchor="middle">${label}</text>
  <text x="${lw + rw / 2}" y="15.5" fill="#FFFFFF" font-family="ui-monospace,monospace" font-size="10.5" font-weight="800" text-anchor="middle">${status}</text>
</svg>`;

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "X-Protected-By": "AgentWall-Firewall",
    },
  });
}
