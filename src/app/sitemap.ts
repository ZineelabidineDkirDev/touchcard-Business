import type { MetadataRoute } from "next";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://touchcard-three.vercel.app").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: siteUrl,
      changeFrequency: "weekly",
      priority: 1,
    },
    { url: `${siteUrl}/demande`, changeFrequency: "monthly", priority: 0.8 },
    ...["/mentions-legales", "/cgv", "/confidentialite"].map((path) => ({ url: `${siteUrl}${path}`, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
}
