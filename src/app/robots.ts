import type { MetadataRoute } from "next";
import { PUBLIC_PAGES, SITE } from "@/lib/site";

/** Only the public website may be crawled. The app and every customer link page stay out. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", disallow: "/", allow: ["/$", ...PUBLIC_PAGES.filter((p) => p !== "/").map((p) => `${p}$`), "/_next/", "/icon.svg", "/keplix-logo.png", "/sitemap.xml"] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
