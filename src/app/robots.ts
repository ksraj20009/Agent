import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/guide", "/pricing", "/security", "/status", "/privacy", "/terms"],
      disallow: ["/dashboard", "/api/"],
    },
  };
}
