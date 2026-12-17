import { NextResponse } from "next/server";
import { listCategories, listMovies, listOttPlatforms } from "@/lib/store";
import type { Movie } from "@/lib/types";

/**
 * Public sync feed for the WordPress site (moviepeck.gt.tc).
 * Vercel admin is the master: the WordPress plugin pulls this JSON and
 * mirrors every published movie. Drafts, Blogger bookkeeping fields and
 * anything secret are never included — fields are picked explicitly.
 */

// Always render fresh from the store; a statically cached copy could
// keep serving a movie after it is unpublished. The short CDN cache
// below (s-maxage=60) is the only caching, so changes show within ~1 min.
export const dynamic = "force-dynamic";

function publicMovie(m: Movie) {
  return {
    title: m.title,
    slug: m.slug,
    type: m.type,
    poster: m.poster,
    backdrop: m.backdrop,
    year: m.year,
    rating: m.rating,
    duration: m.duration,
    quality: m.quality,
    language: m.language,
    platform: m.platform || "",
    categories: Array.isArray(m.categories) ? m.categories : [],
    synopsis: m.synopsis,
    director: m.director,
    cast: m.cast,
    trailerUrl: m.trailerUrl,
    watchUrl: m.watchUrl,
    downloads: (Array.isArray(m.downloads) ? m.downloads : []).map((d) => ({
      label: d?.label || "",
      note: d?.note || "",
      size: d?.size || "",
      url: d?.url || "",
    })),
    screenshots: Array.isArray(m.screenshots) ? m.screenshots : [],
    featured: Boolean(m.featured),
    trending: Boolean(m.trending),
    views: m.views,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
  };
}

export async function GET() {
  // ALL published movies, paginating internally so a big catalogue is
  // never silently truncated by the store's default limit.
  const movies: Movie[] = [];
  const pageSize = 500;
  for (let skip = 0; ; skip += pageSize) {
    const { items, total } = await listMovies({ publishedOnly: true, limit: pageSize, skip });
    movies.push(...items);
    if (items.length === 0 || movies.length >= total) break;
  }

  const [categories, ottPlatforms] = await Promise.all([listCategories(), listOttPlatforms()]);

  return NextResponse.json(
    {
      generatedAt: new Date().toISOString(),
      movies: movies.map(publicMovie),
      categories: categories.map((c) => ({
        name: c.name,
        slug: c.slug,
        sort: c.sort,
        showInNav: Boolean(c.showInNav),
      })),
      ottPlatforms: ottPlatforms.map((p) => ({
        name: p.name,
        slug: p.slug,
        shortText: p.shortText,
        logoUrl: p.logoUrl,
        color: p.color,
        order: p.order,
        visible: Boolean(p.visible),
      })),
    },
    {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}
