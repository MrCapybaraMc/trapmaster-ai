import type { MetadataRoute } from "next";
import { PAGES, SITE_URL } from "../lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.keys(PAGES).map((path) => ({ url: new URL(path, SITE_URL).href }));
}
