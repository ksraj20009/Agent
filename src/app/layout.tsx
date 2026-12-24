import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://agentwall.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AgentWall — AI Firewall, MCP Connector & Context Pilot",
  description:
    "Put a hard wall between every AI & your money. Firewall & MCP connector for Antigravity, Claude Code, OpenCode, Cursor, plus zero-API-key Prompt Shield, CodeWall & EnvGuard for ChatGPT, Claude, Gemini & Perplexity.",
  applicationName: "AgentWall",
  openGraph: {
    title: "AgentWall — Put a hard wall between every AI & your money.",
    description:
      "403 Kill Switch, 429 Loop Guard, CodeWall, EnvGuard & zero-API-key Prompt Shield. 100% ToS-safe & $0 free-tier architecture.",
    type: "website",
    siteName: "AgentWall",
  },
  twitter: {
    card: "summary_large_image",
    title: "AgentWall — AI Firewall, MCP Connector & Context Shield",
    description:
      "Stop runaway loops, database wipes, and leaked API keys across Antigravity, Claude Code, OpenCode, ChatGPT, Claude, Gemini & Perplexity.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "AgentWall",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FF5500",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-canvas text-ink selection:bg-orange-200 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
