import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AgentWall — AI Firewall, MCP Connector & Context Shield",
    short_name: "AgentWall",
    description:
      "Stop runaway AI loops, database wipes, and leaked API keys. Zero-API-key Prompt Shield, CodeWall, EnvGuard & Kill Switch for any AI.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#FF5500",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
