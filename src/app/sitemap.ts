import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://agent-brown-chi.vercel.app";
  const now = new Date();
  const protectSlugs = [
    "openai",
    "groq",
    "openrouter",
    "deepseek",
    "langchain",
    "crewai",
    "autogen",
    "vercel-ai-sdk",
    "mcp",
  ];
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/workflows`, lastModified: now, changeFrequency: "weekly", priority: 0.95 },
    { url: `${base}/tools`, lastModified: now, changeFrequency: "weekly", priority: 0.95 },
    { url: `${base}/docs`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/free`, lastModified: now, changeFrequency: "monthly", priority: 0.85 },
    { url: `${base}/security`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${base}/compare/agentwall-vs-enterprise`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/changelog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/guide`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/pricing`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/status`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    ...protectSlugs.map((s) => ({
      url: `${base}/protect/${s}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
  ];
}
