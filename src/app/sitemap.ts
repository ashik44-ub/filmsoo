import type { MetadataRoute } from "next";
import { listCategories, listMovies, listPages } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")).replace(/\/$/, "");
  const [{ items: movies }, categories, pages] = await Promise.all([
    listMovies({ publishedOnly: true, limit: 5000 }),
    listCategories(),
    listPages(),
  ]);
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/browse`, changeFrequency: "daily", priority: 0.8 },
    ...categories.map((c) => ({
      url: `${base}/genre/${c.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...movies.map((m) => ({
      url: `${base}/movie/${m.slug}`,
      lastModified: new Date(m.updatedAt || m.createdAt),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...pages.map((p) => ({ url: `${base}/page/${p.slug}`, priority: 0.4 })),
  ];
}
