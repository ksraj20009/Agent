import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const alt = `${SITE_NAME} — Runtime Firewall & Kill-Switch for AI Agents`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 68px",
          background: "linear-gradient(135deg, #09090B 0%, #111114 62%, #241008 100%)",
          fontFamily: "sans-serif",
          borderBottom: "12px solid #FF5A1F",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 16,
                background: "linear-gradient(135deg, #FF5A1F 0%, #D35400 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                fontSize: 34,
                fontWeight: 900,
              }}
            >
              K
            </div>
            <div style={{ display: "flex", fontSize: 38, fontWeight: 900, color: "#FFFFFF" }}>
              Kill<span style={{ color: "#FF5A1F" }}>Latch</span>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              background: "rgba(255,90,31,0.16)",
              border: "2px solid #FF5A1F",
              color: "#FF8A4C",
              padding: "10px 22px",
              borderRadius: 999,
              fontSize: 20,
              fontWeight: 800,
            }}
          >
            KILLLATCH · $0 BYOK STACK
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 14,
              fontSize: 64,
              fontWeight: 900,
              lineHeight: 1.06,
              color: "#FFFFFF",
              maxWidth: 1020,
            }}
          >
            <span>The Runtime</span>
            <span style={{ color: "#FF5A1F" }}>Firewall &amp; Kill-Switch</span>
            <span>for AI Agents.</span>
          </div>
          <div style={{ display: "flex", fontSize: 25, color: "#A1A1AA", maxWidth: 960 }}>
            OpenAI · Groq · OpenRouter · DeepSeek · Anthropic · Gemini · MCP · LangChain · CrewAI
          </div>
        </div>

        <div style={{ display: "flex", gap: 16 }}>
          {["403 Kill Switch", "429 Loop Cap", "PII + Secret Shield", "Exact Cache + Trust Page"].map(
            (chip) => (
              <div
                key={chip}
                style={{
                  display: "flex",
                  background: "#111114",
                  border: "2px solid #232329",
                  color: "#FFFFFF",
                  padding: "12px 22px",
                  borderRadius: 12,
                  fontSize: 19,
                  fontWeight: 800,
                }}
              >
                {chip}
              </div>
            )
          )}
        </div>
      </div>
    ),
    { ...size }
  );
}
