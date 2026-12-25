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
  title: "AgentGate — 100% Free Runtime Firewall & Kill-Switch for AI Agents",
  description:
    "Put a hard orange-and-obsidian firewall between every AI agent and your wallet. 403 Kill Switch, 429 Loop Guard, PII Redactor, Secret Leak Blocker, Exact Cache, Fallback Routing & zero-API-key tools.",
  applicationName: "AgentGate",
  openGraph: {
    title: "AgentGate — The 100% Free Runtime Firewall & Kill-Switch for AI Agents",
    description:
      "Stop runaway loops, prompt injections, secret leaks, and rogue tool calls in 1 line. Zero keys stored. Free forever.",
    type: "website",
    siteName: "AgentGate",
  },
  twitter: {
    card: "summary_large_image",
    title: "AgentGate — Free AI Agent Firewall & Kill-Switch",
    description:
      "403 Kill Switch, 429 Loop Guard, PII Redactor, Secret Blocker, Caching & Trust Pages. $0 forever.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AgentGate",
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
