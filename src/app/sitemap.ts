import type { MetadataRoute } from "next";
import { PROTECT_PAGES } from "@/lib/protect-pages";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPaths = [
    "/",
    "/tools",
    "/docs",
    "/free",
    "/pricing",
    "/compare/killlatch-vs-enterprise",
    "/security",
    "/guide",
    "/changelog",
    "/status",
    "/privacy",
    "/terms",
  ];

  const now = new Date();
  return [
    ...staticPaths.map((p) => ({
      url: `${SITE_URL}${p}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: p === "/" ? 1 : p === "/tools" || p === "/docs" ? 0.9 : 0.7,
    })),
    ...Object.keys(PROTECT_PAGES).map((slug) => ({
      url: `${SITE_URL}/protect/${slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
