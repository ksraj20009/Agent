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

export const metadata: Metadata = {
  title: "AgentWall — AI Firewall, MCP Connector & Context Pilot",
  description:
    "Bold enterprise firewall & human-in-loop prompt shield for Antigravity, Claude Code, OpenCode, Cursor, ChatGPT, Claude, Gemini & Perplexity. Zero API keys needed for web pilot, CodeWall & EnvGuard.",
  applicationName: "AgentWall",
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
