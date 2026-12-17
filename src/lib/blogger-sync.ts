import type { Movie } from "./types";
import { listCategories, listOttPlatforms, updateMovieBloggerSync } from "./store";
import { bloggerConfigStatus, syncMovieToBlogger } from "./blogger";
import { siteUrl } from "./site";

/**
 * Orchestration shared by the admin save/delete routes and the manual
 * resync endpoint: push one movie to Blogspot and persist the outcome
 * (post id / synced-at / error) on the movie record.
 *
 * A Blogger failure NEVER throws out of here — saving a movie in the
 * admin must succeed even if Google is down or the token expired.
 * The error is stored on the movie (bloggerSyncError) and returned.
 */

export interface BloggerSyncOutcome {
  configured: boolean;
  skipped?: boolean;
  ok?: boolean;
  deleted?: boolean;
  error?: string;
  /** The movie with sync fields updated (same object if nothing changed). */
  movie: Movie;
}

export interface BloggerNameMaps {
  categoryNames: Record<string, string>;
  platformNames: Record<string, string>;
}

export async function loadBloggerNameMaps(): Promise<BloggerNameMaps> {
  const [categories, platforms] = await Promise.all([listCategories(), listOttPlatforms()]);
  return {
    categoryNames: Object.fromEntries(categories.map((c) => [c.slug, c.name])),
    platformNames: Object.fromEntries(platforms.map((p) => [p.slug, p.name])),
  };
}

export async function syncOneMovieToBlogger(
  movie: Movie,
  names?: BloggerNameMaps
): Promise<BloggerSyncOutcome> {
  const { configured } = bloggerConfigStatus();
  if (!configured) return { configured: false, skipped: true, movie };

  try {
    const maps = names || (await loadBloggerNameMaps());
    const result = await syncMovieToBlogger(movie, {
      categoryNames: maps.categoryNames,
      platformName: movie.platform ? maps.platformNames[movie.platform] : undefined,
      siteUrl: siteUrl(),
    });

    if ("skipped" in result) return { configured: true, skipped: true, movie };

    const patch = {
      bloggerPostId: result.bloggerPostId,
      bloggerSyncedAt: Date.now(),
      bloggerSyncError: "",
    };
    const updated = (await updateMovieBloggerSync(movie.id, patch)) || { ...movie, ...patch };
    return {
      configured: true,
      ok: "ok" in result ? true : undefined,
      deleted: "deleted" in result ? true : undefined,
      movie: updated,
    };
  } catch (err) {
    const error = (err instanceof Error ? err.message : String(err)).slice(0, 500);
    let updated = movie;
    try {
      updated =
        (await updateMovieBloggerSync(movie.id, { bloggerSyncError: error })) ||
        { ...movie, bloggerSyncError: error };
    } catch {
      /* recording the error is best-effort; the save already succeeded */
    }
    return { configured: true, error, movie: updated };
  }
}
