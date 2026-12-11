import type { MetadataRoute } from "next";

/** Intentionally empty: this app is noindex. The main KEPLIX website owns the sitemap. */
export default function sitemap(): MetadataRoute.Sitemap { return []; }
