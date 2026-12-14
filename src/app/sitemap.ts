import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { listCategories, listMovies, listOttPlatforms, listPages } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [{ items: movies }, categories, pages, platforms] = await Promise.all([
    listMovies({ publishedOnly: true, limit: 5000 }),
    listCategories(),
    listPages(),
    listOttPlatforms({ visibleOnly: true }),
  ]);
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/browse`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/ott`, changeFrequency: "daily", priority: 0.7 },
    ...platforms.map((p) => ({
      url: `${base}/ott/${p.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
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
