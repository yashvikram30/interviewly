import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Everything personal or interactive-only is kept out of the index: account pages, sign-in, the editor,
// per-user debug reports and the APIs.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/signin", "/profile", "/settings", "/analytics", "/schedule", "/start", "/learn", "/debug/*/report", "/debug/*/review", "/debug/*/reviews", "/debug/random/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
