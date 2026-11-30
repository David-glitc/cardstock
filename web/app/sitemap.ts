import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://stockdrop-theta.vercel.app";
  return [
    { url: base, lastModified: new Date("2026-11-29"), changeFrequency: "daily", priority: 1 },
    { url: `${base}/create`, lastModified: new Date("2026-11-29"), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/treasury`, lastModified: new Date("2026-11-29"), changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/build`, lastModified: new Date("2026-11-29"), changeFrequency: "weekly", priority: 0.6 },
  ];
}