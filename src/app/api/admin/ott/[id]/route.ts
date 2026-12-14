import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { deleteOttPlatform, saveOttPlatform } from "@/lib/store";
import { slugify } from "@/lib/types";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body?.name) return NextResponse.json({ error: "Name is required." }, { status: 400 });
  body.id = id;
  body.slug = slugify(body.slug || body.name);
  return NextResponse.json({ platform: await saveOttPlatform(body) });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  await deleteOttPlatform(id);
  return NextResponse.json({ ok: true });
}
