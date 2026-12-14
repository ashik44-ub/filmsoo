import { NextResponse } from "next/server";
import { checkCredentials, setAdminCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = String(body?.email || "");
  const password = String(body?.password || "");
  if (!checkCredentials(email, password)) {
    return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
  }
  await setAdminCookie(email);
  return NextResponse.json({ ok: true });
}
