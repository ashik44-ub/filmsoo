import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { deleteMovie, listMovies, saveMovie } from "@/lib/store";
import { slugify } from "@/lib/types";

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
  const movie = await saveMovie(body);
  return NextResponse.json({ movie });
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await deleteMovie(id);
  return NextResponse.json({ ok: true });
}
