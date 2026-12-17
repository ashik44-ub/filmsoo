import type { Movie } from "./types";
import { buildBloggerPost, type BloggerPostOptions } from "./blogger-core";

export {
  escapeHtml,
  safeHttpUrl,
  bloggerLabels,
  buildBloggerPost,
} from "./blogger-core";
export type { BloggerMovieInput, BloggerPostOptions } from "./blogger-core";

/**
 * Blogspot (Blogger API v3) push client.
 *
 * Configured purely from environment variables (set them in Vercel
 * Settings -> Environment Variables, never in code/chat/GitHub):
 *   BLOGGER_BLOG_ID       numeric id of the Blogspot blog
 *   GOOGLE_CLIENT_ID      OAuth 2.0 client id (Web application)
 *   GOOGLE_CLIENT_SECRET  OAuth 2.0 client secret
 *   GOOGLE_REFRESH_TOKEN  refresh token for scope .../auth/blogger,
 *                         issued to the Google account that owns the blog
 *
 * Without all four, every function here is a no-op ("skipped"), so the
 * site works exactly as before until Blogspot is connected.
 * See README-SYNC.md for the step-by-step Google Cloud setup.
 */

const ENV_NAMES = [
  "BLOGGER_BLOG_ID",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_REFRESH_TOKEN",
] as const;

function env(name: (typeof ENV_NAMES)[number]): string {
  return (process.env[name] || "").trim();
}

export function bloggerConfigStatus(): { configured: boolean; missing: string[] } {
  const missing = ENV_NAMES.filter((name) => !env(name));
  return { configured: missing.length === 0, missing: [...missing] };
}

export type BloggerSyncResult =
  | { skipped: true; reason: string }
  | { ok: true; bloggerPostId: string }
  | { deleted: true; bloggerPostId: "" };

// ---- OAuth: refresh token -> access token (cached in module memory) --------
let cachedToken: { value: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAt - 60_000 > now) return cachedToken.value;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: env("GOOGLE_CLIENT_ID"),
      client_secret: env("GOOGLE_CLIENT_SECRET"),
      refresh_token: env("GOOGLE_REFRESH_TOKEN"),
    }).toString(),
  });
  const text = await res.text().catch(() => "");
  if (!res.ok) {
    // Error body only — never include the request (it holds secrets).
    throw new Error(`Blogger OAuth failed (HTTP ${res.status}): ${text.slice(0, 300)}`);
  }
  let data: { access_token?: string; expires_in?: number };
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Blogger OAuth failed: unreadable token response");
  }
  if (!data.access_token) throw new Error("Blogger OAuth failed: no access_token in response");
  cachedToken = {
    value: data.access_token,
    expiresAt: now + (Number(data.expires_in) || 3600) * 1000,
  };
  return cachedToken.value;
}

// ---- Blogger API -------------------------------------------------------------
function postsUrl(postId?: string): string {
  const base = `https://www.googleapis.com/blogger/v3/blogs/${encodeURIComponent(
    env("BLOGGER_BLOG_ID")
  )}/posts`;
  return postId ? `${base}/${encodeURIComponent(postId)}` : base;
}

async function bloggerRequest(
  url: string,
  method: string,
  body?: unknown
): Promise<{ status: number; text: string }> {
  const token = await getAccessToken();
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, text: await res.text().catch(() => "") };
}

function httpError(action: string, status: number, text: string): Error {
  return new Error(`Blogger ${action} failed (HTTP ${status}): ${text.slice(0, 300)}`);
}

async function insertPost(movie: Movie, opts: BloggerPostOptions): Promise<string> {
  const post = buildBloggerPost(movie, opts);
  const { status, text } = await bloggerRequest(`${postsUrl()}?isDraft=false`, "POST", {
    kind: "blogger#post",
    title: post.title,
    content: post.content,
    labels: post.labels,
  });
  if (status < 200 || status >= 300) throw httpError("insert", status, text);
  let id = "";
  try {
    id = String(JSON.parse(text)?.id || "");
  } catch {
    /* handled below */
  }
  if (!id) throw new Error("Blogger insert failed: no post id in response");
  return id;
}

/**
 * Delete a Blogspot post. Best-effort: a post that is already gone
 * (HTTP 404) counts as success. Throws on other HTTP errors so the
 * caller can record them; callers that must not fail should catch.
 */
export async function deleteBloggerPost(
  postId: string
): Promise<{ skipped: true; reason: string } | { deleted: true }> {
  if (!postId) return { skipped: true, reason: "no bloggerPostId" };
  const { configured } = bloggerConfigStatus();
  if (!configured) return { skipped: true, reason: "Blogger not configured" };
  const { status, text } = await bloggerRequest(postsUrl(postId), "DELETE");
  if (status === 404 || (status >= 200 && status < 300)) return { deleted: true };
  throw httpError("delete", status, text);
}

/**
 * Push one movie to Blogspot, keeping exactly one Blogger post per movie:
 *  - not configured            -> skipped (site keeps working as before)
 *  - draft + has Blogger post  -> delete the post (drafts never stay public)
 *  - draft + no Blogger post   -> skipped
 *  - published + bloggerPostId -> PATCH that post (404 = it was deleted on
 *                                 Blogger by hand, so insert a fresh one)
 *  - published, no id yet      -> POST insert
 * Throws on HTTP errors (status + truncated body, never any secret).
 */
export async function syncMovieToBlogger(
  movie: Movie,
  opts: BloggerPostOptions = {}
): Promise<BloggerSyncResult> {
  const { configured } = bloggerConfigStatus();
  if (!configured) return { skipped: true, reason: "Blogger not configured" };

  const existingId = (movie.bloggerPostId || "").trim();

  if (movie.status !== "published") {
    if (!existingId) return { skipped: true, reason: "draft without Blogger post" };
    await deleteBloggerPost(existingId);
    return { deleted: true, bloggerPostId: "" };
  }

  if (existingId) {
    const post = buildBloggerPost(movie, opts);
    const { status, text } = await bloggerRequest(postsUrl(existingId), "PATCH", {
      kind: "blogger#post",
      title: post.title,
      content: post.content,
      labels: post.labels,
    });
    if (status >= 200 && status < 300) return { ok: true, bloggerPostId: existingId };
    if (status !== 404) throw httpError("update", status, text);
    // Post was deleted on Blogger manually — fall through and re-insert.
  }

  const bloggerPostId = await insertPost(movie, opts);
  return { ok: true, bloggerPostId };
}
