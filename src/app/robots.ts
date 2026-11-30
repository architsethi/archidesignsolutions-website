import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // The admin address is intentionally not listed: robots.txt is public.
        disallow: ["/api/"],
      },
    ],
    sitemap: "https://archidesignsolutions.com/sitemap.xml",
  };
}
