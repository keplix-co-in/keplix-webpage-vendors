import type { MetadataRoute } from "next";

/** The app is private. Marketing and SEO live on the main KEPLIX website. */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", disallow: "/" }] };
}
