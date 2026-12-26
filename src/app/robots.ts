import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/tools",
          "/docs",
          "/free",
          "/pricing",
          "/compare/",
          "/security",
          "/guide",
          "/changelog",
          "/status",
          "/privacy",
          "/terms",
          "/protect/",
          "/trust/",
          "/llms.txt",
          "/llms-full.txt",
        ],
        disallow: ["/dashboard", "/agents", "/workflows", "/approvals", "/ledger", "/api/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
