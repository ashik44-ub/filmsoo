import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { listMovies } from "@/lib/store";
import type { Movie } from "@/lib/types";
import { bloggerConfigStatus } from "@/lib/blogger";
import { loadBloggerNameMaps, syncOneMovieToBlogger } from "@/lib/blogger-sync";

/**
 * Manual Blogspot resync (admin only).
 *   GET  -> { configured, missing }   (which env vars are still unset)
 *   POST -> push every published movie to Blogspot (insert or update),
 *           and delete Blogspot posts of drafts that still have one.
 *           Sequential on purpose, to respect Blogger API quota.
 * Use after first connecting Blogspot, or if sync errors piled up.
 * See README-SYNC.md for how to call this from the browser console.
 */

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(bloggerConfigStatus());
}

export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { configured, missing } = bloggerConfigStatus();
  if (!configured) {
    return NextResponse.json({ configured: false, missing, total: 0, ok: 0, failed: 0, results: [] });
  }

  // Every movie, published and draft, paginating internally.
  const all: Movie[] = [];
  const pageSize = 500;
  for (let skip = 0; ; skip += pageSize) {
    const { items, total } = await listMovies({ limit: pageSize, skip });
    all.push(...items);
    if (items.length === 0 || all.length >= total) break;
  }

  const names = await loadBloggerNameMaps();
  const results: Array<{ slug: string; title: string; ok: boolean; error?: string }> = [];

  for (const movie of all) {
    // Drafts only need work if a Blogspot post is still hanging around.
    if (movie.status !== "published" && !movie.bloggerPostId) continue;
    const outcome = await syncOneMovieToBlogger(movie, names);
    if (outcome.error) {
      results.push({ slug: movie.slug, title: movie.title, ok: false, error: outcome.error });
    } else {
      results.push({ slug: movie.slug, title: movie.title, ok: true });
    }
  }

  const ok = results.filter((r) => r.ok).length;
  return NextResponse.json({
    configured: true,
    total: results.length,
    ok,
    failed: results.length - ok,
    results,
  });
}
