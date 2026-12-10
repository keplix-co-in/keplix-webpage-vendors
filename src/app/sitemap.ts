import type { MetadataRoute } from "next";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://garage-os.example.com";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/pricing", "/login", "/signup", "/terms", "/privacy"].map((p) => ({ url: `${site}${p}`, changeFrequency: "monthly", priority: p === "" ? 1 : 0.6 }));
}
