import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { deleteMovie, getMovieById, listMovies, saveMovie } from "@/lib/store";
import { slugify } from "@/lib/types";
import { bloggerConfigStatus, deleteBloggerPost } from "@/lib/blogger";
import { syncOneMovieToBlogger } from "@/lib/blogger-sync";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { items, total } = await listMovies({ limit: 500 });
  return NextResponse.json({ items, total });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body?.title) return NextResponse.json({ error: "Title is required." }, { status: 400 });
  body.slug = slugify(body.slug || body.title);
  const saved = await saveMovie(body);

  // Push to Blogspot (insert / update / delete-if-draft). A Blogger
  // failure never fails the save — it is reported in bloggerSync and
  // stored on the movie; the admin UI only reads `movie`, so the extra
  // field is harmless. WordPress picks the change up from
  // GET /api/sync/movies on its next pull.
  const sync = await syncOneMovieToBlogger(saved);
  return NextResponse.json({
    movie: sync.movie,
    bloggerSync: {
      configured: sync.configured,
      skipped: sync.skipped,
      ok: sync.ok,
      deleted: sync.deleted,
      error: sync.error,
    },
  });
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  // Remove the Blogspot copy too (best-effort: a Blogger failure must
  // not block deleting the movie here; WordPress drops it on next pull
  // because it disappears from the public sync feed).
  const existing = await getMovieById(id);
  const { configured } = bloggerConfigStatus();
  let bloggerSync: { configured: boolean; skipped?: boolean; deleted?: boolean; error?: string } =
    { configured, skipped: true };
  if (configured && existing?.bloggerPostId) {
    try {
      const result = await deleteBloggerPost(existing.bloggerPostId);
      bloggerSync =
        "deleted" in result ? { configured, deleted: true } : { configured, skipped: true };
    } catch (err) {
      bloggerSync = {
        configured,
        error: (err instanceof Error ? err.message : String(err)).slice(0, 500),
      };
    }
  }

  await deleteMovie(id);
  return NextResponse.json({ ok: true, bloggerSync });
}
