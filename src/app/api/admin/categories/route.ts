import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { deleteCategory, listCategories, saveCategory } from "@/lib/store";
import { slugify } from "@/lib/types";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ items: await listCategories() });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body?.name) return NextResponse.json({ error: "Name is required." }, { status: 400 });
  body.slug = slugify(body.slug || body.name);
  return NextResponse.json({ category: await saveCategory(body) });
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await deleteCategory(id);
  return NextResponse.json({ ok: true });
}
