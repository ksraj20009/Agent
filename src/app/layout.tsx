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

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://agent-brown-chi.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AgentWall — 100% Free Runtime Firewall & Multi-Agent Studio",
  description:
    "Put an unmistakable obsidian-and-orange firewall between every AI agent and your wallet. Multi-agent workflows, 403 Kill Switch, 429 Loop Guard, PII Redactor, Secret Leak Blocker, Exact Cache, Fallback Routing & zero-key tools.",
  applicationName: "AgentWall",
  openGraph: {
    title: "AgentWall — The 100% Free Runtime Firewall & Multi-Agent Studio",
    description:
      "Stop runaway loops, prompt injections, secret leaks, and rogue tool calls in 1 line. Run guarded dual-agent workflows. Zero keys stored. Free forever.",
    type: "website",
    siteName: "AgentWall",
  },
  twitter: {
    card: "summary_large_image",
    title: "AgentWall — Free AI Agent Firewall & Multi-Agent Studio",
    description:
      "403 Kill Switch, 429 Loop Guard, PII Redactor, Secret Blocker, Dual-Agent Workflows & Trust Pages. $0 forever.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AgentWall",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FF5A1F",
  colorScheme: "dark light",
};

const themeInitScript = `try{if(localStorage.getItem('ag_theme')==='light'){document.documentElement.dataset.theme='light';}}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-canvas text-ink selection:bg-brand/30 selection:text-ink">
        {children}
      </body>
    </html>
  );
}
