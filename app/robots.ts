import type { MetadataRoute } from "next";
import { SITE_URL } from "../lib/site";

// Private pages carry a noindex header (next.config.ts). They are not blocked here,
// because a robot has to open a page to see that header.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: new URL("/sitemap.xml", SITE_URL).href };
}
