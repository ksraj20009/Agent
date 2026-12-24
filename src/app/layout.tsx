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
  title: "AgentWall — Safe AI Context Pilot, Code Reviewer & Runtime Firewall",
  description:
    "100% ToS-safe, $0-cost AI workspace: Zero-API-key Context Vault & Prompt Pilot for ChatGPT, Claude, Gemini & Perplexity, CodeWall static code reviewer, Chrome Extension MV3, and BYOK runtime firewall with kill switch.",
  applicationName: "AgentWall",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0A0F2C",
  colorScheme: "dark",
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
      <body className="min-h-full flex flex-col bg-canvas text-ink selection:bg-violet/40 selection:text-white">
        {children}
      </body>
    </html>
  );
}
