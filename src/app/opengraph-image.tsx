import { ImageResponse } from "next/og";

export const alt = "AgentWall — White & Orange AI Firewall, MCP Connector & Context Shield";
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
          background:
            "linear-gradient(135deg, #FFFFFF 0%, #FFF7F0 58%, #FFE7D4 100%)",
          fontFamily: "sans-serif",
          borderBottom: "14px solid #FF5500",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 18,
                background: "linear-gradient(135deg, #FF4500 0%, #FF9500 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                fontSize: 34,
                fontWeight: 900,
              }}
            >
              A
            </div>
            <div style={{ display: "flex", fontSize: 38, fontWeight: 900, color: "#0F172A" }}>
              Agent<span style={{ color: "#FF5500" }}>Wall</span>
            </div>
          </div>
          <div
            style={{
              background: "#ECFDF5",
              border: "2px solid #6EE7B7",
              color: "#047857",
              padding: "10px 22px",
              borderRadius: 999,
              fontSize: 20,
              fontWeight: 800,
            }}
          >
            $0 FREE FOREVER · TOS-SAFE
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 14,
              fontSize: 66,
              fontWeight: 900,
              lineHeight: 1.06,
              color: "#0F172A",
              maxWidth: 1000,
            }}
          >
            <span>Put a hard wall between</span>
            <span style={{ color: "#FF5500" }}>every AI &amp; your money.</span>
          </div>
          <div style={{ fontSize: 27, color: "#475569", maxWidth: 920 }}>
            Antigravity MCP · Claude Code · OpenCode · Cursor · ChatGPT · Claude · Gemini · Perplexity
          </div>
        </div>

        <div style={{ display: "flex", gap: 18 }}>
          {["403 Kill Switch", "429 Loop Guard", "CodeWall + EnvGuard", "MV3 Safe Extension"].map(
            (chip) => (
              <div
                key={chip}
                style={{
                  background: "#FFFFFF",
                  border: "2px solid #FFBA8C",
                  color: "#C2410C",
                  padding: "12px 22px",
                  borderRadius: 16,
                  fontSize: 20,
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
